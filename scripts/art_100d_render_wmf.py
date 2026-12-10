"""Rasterize the Word metafile with Windows GDI+ text positioning."""

from contextlib import ExitStack
from ctypes import POINTER, Structure, WinDLL, byref, c_int, c_size_t, c_uint, c_void_p, string_at
from functools import lru_cache

from PIL import Image


class StartupInput(Structure):
    _fields_ = [("version", c_uint), ("callback", c_void_p), ("suppress_worker", c_int), ("suppress_codecs", c_int)]


class Rectangle(Structure):
    _fields_ = [("x", c_int), ("y", c_int), ("width", c_int), ("height", c_int)]


class BitmapData(Structure):
    _fields_ = [("width", c_uint), ("height", c_uint), ("stride", c_int), ("format", c_int),
                ("pixels", c_void_p), ("reserved", c_size_t)]


def check(status):
    if status:
        raise OSError(f"GDI+ metafile error {status}")


@lru_cache(maxsize=1)
def gdiplus():
    from atexit import register

    gdip = WinDLL("gdiplus")
    gdip.GdiplusStartup.argtypes = [POINTER(c_size_t), POINTER(StartupInput), c_void_p]
    gdip.GdiplusShutdown.argtypes = [c_size_t]
    gdip.GdiplusShutdown.restype = None
    token = c_size_t()
    check(gdip.GdiplusStartup(byref(token), byref(StartupInput(1)), None))
    register(gdip.GdiplusShutdown, token)
    gdip.GdipGraphicsClear.argtypes = [c_void_p, c_uint]
    stream = WinDLL("shlwapi").SHCreateMemStream
    stream.argtypes = [c_void_p, c_uint]
    stream.restype = c_void_p
    return gdip, stream


def render_wmf(data, size):
    gdip, create_stream = gdiplus()
    argb = 0x26200A
    width, height = size
    with ExitStack() as resources:
        stream = c_void_p(create_stream(data, len(data)))
        if not stream:
            raise OSError("Could not open the Word metafile image stream")
        from ctypes import WINFUNCTYPE, cast

        vtable = cast(stream, POINTER(POINTER(c_void_p))).contents
        resources.callback(WINFUNCTYPE(c_uint, c_void_p)(vtable[2]), stream)
        original = c_void_p()
        check(gdip.GdipLoadImageFromStream(stream, byref(original)))
        resources.callback(gdip.GdipDisposeImage, original)
        bitmap = c_void_p()
        check(gdip.GdipCreateBitmapFromScan0(width, height, 0, argb, c_void_p(), byref(bitmap)))
        resources.callback(gdip.GdipDisposeImage, bitmap)
        graphics = c_void_p()
        check(gdip.GdipGetImageGraphicsContext(bitmap, byref(graphics)))
        try:
            check(gdip.GdipGraphicsClear(graphics, 0xFFFFFFFF))
            check(gdip.GdipDrawImageRectI(graphics, original, 0, 0, width, height))
        finally:
            gdip.GdipDeleteGraphics(graphics)
        locked = BitmapData()
        check(gdip.GdipBitmapLockBits(bitmap, byref(Rectangle(0, 0, width, height)), 1, argb, byref(locked)))
        try:
            stride = abs(locked.stride)
            pixels = locked.pixels if locked.stride > 0 else locked.pixels - stride * (height - 1)
            return Image.frombytes("RGBA", size, string_at(pixels, stride * height), "raw", "BGRA", stride,
                                   1 if locked.stride > 0 else -1)
        finally:
            gdip.GdipBitmapUnlockBits(bitmap, byref(locked))
