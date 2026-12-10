"""Object path shared by local and R2-backed question figures."""
import hashlib


def question_image_key(image_bytes):
    return "q_images/img_" + hashlib.sha1(image_bytes).hexdigest()[:12] + ".webp"
