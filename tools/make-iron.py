"""Draws the iron behind every panel: assets/ui/iron.webp, a dark hammered sheet that repeats. Needs numpy and Pillow."""
import numpy as np
from PIL import Image

N = 256
rng = np.random.default_rng(7)
fx = np.fft.fftfreq(N)[:, None]
fy = np.fft.fftfreq(N)[None, :]


def noise(low, stretch=1.0):
    """Smooth noise that meets itself at every edge."""
    r = np.hypot(fx * stretch, fy) * N
    f = np.fft.fft2(rng.standard_normal((N, N))) * np.exp(-((r / low) ** 2))
    n = np.fft.ifft2(f).real
    return n / n.std()


height = noise(9) * 1.0 + noise(30) * 0.35
light = (np.roll(height, 1, 0) - np.roll(height, -1, 0)) * 0.9 + (np.roll(height, 1, 1) - np.roll(height, -1, 1)) * 0.5
grain = noise(90, 0.2) * 0.5  # Long scratches, from being dragged.
tone = 24 + light * 17 + grain * 5 + noise(3) * 1.6
rust = np.clip(noise(5) - 1.1, 0, 1.4)
rgb = np.stack([tone * 0.95 + rust * 13, tone * 0.99 + rust * 4, tone * 1.16 - rust * 1], -1)
Image.fromarray(np.clip(rgb, 0, 255).astype("uint8")).save("assets/ui/iron.webp", quality=88, method=6)
