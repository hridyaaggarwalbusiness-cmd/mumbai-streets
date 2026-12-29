"""Prepare shared wall grain from the game's CC0 Worn Plaster Wall."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps
root=Path(__file__).resolve().parent
a=Image.open(root.parents[1]/'assets/plaster.jpg').convert('L')
a=a.resize((384,384),Image.Resampling.LANCZOS)
a=a.filter(ImageFilter.UnsharpMask(radius=2,percent=115,threshold=4))
a=ImageOps.autocontrast(a,cutoff=.5).point(lambda n: 132+.48*n)
a.convert('RGB').save(root/'grain.jpg',quality=79,optimize=True)
