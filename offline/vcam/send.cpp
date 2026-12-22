#include <softcam/softcam.h>
#include <cstdio>
#include <vector>
#include <io.h>
#include <fcntl.h>

int main() {
    _setmode(_fileno(stdin), _O_BINARY);
    scCamera cam = scCreateCamera(1280, 720, 0);
    if (!cam) return 1;
    std::vector<unsigned char> frame(1280 * 720 * 3);
    while (fread(frame.data(), 1, frame.size(), stdin) == frame.size())
        scSendFrame(cam, frame.data());
    scDeleteCamera(cam);
    return 0;
}
