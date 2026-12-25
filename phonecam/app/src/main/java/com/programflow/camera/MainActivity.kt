package com.programflow.camera

import android.Manifest
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Matrix
import android.os.Bundle
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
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

    private val ask = registerForActivityResult(ActivityResultContracts.RequestPermission()) { if (it) start() }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        view = PreviewView(this)
        info = TextView(this).apply { setTextColor(Color.WHITE); setBackgroundColor(0x99000000.toInt()); textSize = 16f; setPadding(24, 16, 24, 16); setOnClickListener { showIp() } }
        setContentView(FrameLayout(this).apply { addView(view); addView(info, FrameLayout.LayoutParams(-2, -2)) })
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
                .setTargetResolution(android.util.Size(1280, 720))
                .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build()
            analysis.setAnalyzer(Executors.newSingleThreadExecutor()) { image ->
                val m = Matrix().apply { postRotate(image.imageInfo.rotationDegrees.toFloat()) }
                val raw = image.toBitmap()
                val out = ByteArrayOutputStream()
                Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true).compress(Bitmap.CompressFormat.JPEG, 75, out)
                image.close()
                synchronized(lock) { frame = out.toByteArray(); seq++; lock.notifyAll() }
            }
            future.get().apply { unbindAll(); bindToLifecycle(this@MainActivity, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis) }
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
                            c.getInputStream().read(ByteArray(2048))
                            val o = c.getOutputStream()
                            o.write("HTTP/1.1 200 OK\r\nCache-Control: no-store\r\nContent-Type: multipart/x-mixed-replace; boundary=f\r\n\r\n".toByteArray())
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
