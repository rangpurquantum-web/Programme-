package com.programflow.camera

import android.Manifest
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Matrix
import android.os.Bundle
import android.view.WindowManager
import android.view.Gravity
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import java.io.ByteArrayOutputStream
import java.net.NetworkInterface
import java.net.ServerSocket
import java.util.concurrent.Executors
import kotlin.concurrent.thread

class MainActivity : ComponentActivity() {
    private val lock = Object()
    private var frame: ByteArray? = null
    private var seq = 0L
    private var server: ServerSocket? = null
    private lateinit var view: PreviewView
    private lateinit var info: TextView

    private var camera: Camera? = null
    private var front = false
    private var res = 1
    private var zoom = 0f
    private val sizes = listOf(640 to 480, 1280 to 720, 1920 to 1080)
    private val worker = Executors.newSingleThreadExecutor()
    private var granted = false

    private val ask = registerForActivityResult(ActivityResultContracts.RequestPermission()) { if (it) { granted = true; start() } }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        view = PreviewView(this)
        info = TextView(this).apply { setTextColor(Color.WHITE); setBackgroundColor(0x99000000.toInt()); textSize = 16f; setPadding(24, 16, 24, 16); setOnClickListener { showIp() } }
        val quality = Button(this).apply {
            text = "720p"
            setOnClickListener { res = (res + 1) % sizes.size; text = "${sizes[res].second}p"; if (granted) start() }
        }
        val flip = Button(this).apply { text = "সামনে / পেছনে"; setOnClickListener { front = !front; if (granted) start() } }
        val slider = SeekBar(this).apply {
            max = 100
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, user: Boolean) { zoom = v / 100f; camera?.cameraControl?.setLinearZoom(zoom) }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        val bar = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(0x99000000.toInt())
            addView(quality); addView(flip); addView(slider, LinearLayout.LayoutParams(0, -2, 1f))
        }
        setContentView(FrameLayout(this).apply {
            addView(view)
            addView(info, FrameLayout.LayoutParams(-2, -2))
            addView(bar, FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM))
        })
        serve()
        ask.launch(Manifest.permission.CAMERA)
    }

    override fun onResume() { super.onResume(); showIp() }

    private fun showIp() {
        val ips = NetworkInterface.getNetworkInterfaces().toList().flatMap { n ->
            n.inetAddresses.toList().filter { !it.isLoopbackAddress && it.address.size == 4 }.map { "${it.hostAddress}  (${n.name})" }
        }
        info.text = if (ips.isEmpty()) "USB tethering চালু করুন, তারপর এখানে চাপুন" else "IP:\n" + ips.joinToString("\n")
    }

    private fun start() {
        val future = ProcessCameraProvider.getInstance(this)
        future.addListener({
            val preview = Preview.Builder().build().also { it.setSurfaceProvider(view.surfaceProvider) }
            @Suppress("DEPRECATION")
            val analysis = ImageAnalysis.Builder()
                .setTargetResolution(android.util.Size(sizes[res].first, sizes[res].second))
                .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build()
            analysis.setAnalyzer(worker) { image ->
                try {
                    val m = Matrix().apply { postRotate(image.imageInfo.rotationDegrees.toFloat()) }
                    val raw = image.toBitmap()
                    val pic = Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true)
                    val out = ByteArrayOutputStream()
                    pic.compress(Bitmap.CompressFormat.JPEG, 75, out)
                    if (pic !== raw) pic.recycle()
                    raw.recycle()
                    synchronized(lock) { frame = out.toByteArray(); seq++; lock.notifyAll() }
                } catch (_: Throwable) {
                } finally {
                    image.close()
                }
            }
            val provider = future.get()
            val side = if (front) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA
            provider.unbindAll()
            camera = provider.bindToLifecycle(this, side, preview, analysis).also { it.cameraControl.setLinearZoom(zoom) }
        }, ContextCompat.getMainExecutor(this))
    }

    // MJPEG stream on port 8555
    private fun serve() = thread {
        try {
            val s = ServerSocket(8555).also { server = it }
            while (true) {
                val client = s.accept()
                thread {
                    try {
                        client.use { c ->
                            val req = ByteArray(2048)
                            val n = c.getInputStream().read(req)
                            val type = if (String(req, 0, maxOf(n, 0)).contains("raw=1")) "application/octet-stream" else "multipart/x-mixed-replace; boundary=f"
                            val o = c.getOutputStream()
                            o.write("HTTP/1.1 200 OK\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *\r\nContent-Type: $type\r\n\r\n".toByteArray())
                            var last = 0L
                            while (true) {
                                var next: ByteArray? = null
                                synchronized(lock) { while (seq == last) lock.wait(); last = seq; next = frame }
                                val f = next!!
                                o.write("--f\r\nContent-Type: image/jpeg\r\nContent-Length: ${f.size}\r\n\r\n".toByteArray())
                                o.write(f)
                                o.write("\r\n".toByteArray())
                                o.flush()
                            }
                        }
                    } catch (_: Exception) {}
                }
            }
        } catch (_: Exception) {}
    }

    override fun onDestroy() { server?.close(); super.onDestroy() }
}
