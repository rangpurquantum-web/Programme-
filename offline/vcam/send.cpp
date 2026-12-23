#include <softcam/softcam.h>
#include <cstdio>
#include <cstring>
#include <vector>
#include <io.h>
#include <fcntl.h>

int main(int argc, char** argv) {
    const int W = 1280, H = 720;
    bool mirror = false, flip = false;
    for (int i = 1; i < argc; i++) {
        if (!strcmp(argv[i], "h")) mirror = true;
        if (!strcmp(argv[i], "v")) flip = true;
    }
    _setmode(_fileno(stdin), _O_BINARY);
    scCamera cam = scCreateCamera(W, H, 0);
    if (!cam) return 1;
    std::vector<unsigned char> in(W * H * 4), out(W * H * 3);
    while (fread(in.data(), 1, in.size(), stdin) == in.size()) {
        for (int y = 0; y < H; y++) {
            const unsigned char* s = &in[(flip ? H - 1 - y : y) * W * 4];
            unsigned char* d = &out[y * W * 3];
            for (int x = 0; x < W; x++)
                memcpy(d + x * 3, s + (mirror ? W - 1 - x : x) * 4, 3);
        }
        scSendFrame(cam, out.data());
    }
    scDeleteCamera(cam);
    return 0;
}
