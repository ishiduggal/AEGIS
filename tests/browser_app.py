"""Test both distributions at the same origin, with the static build under a prefix."""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from lab.api import app as local
from lab.api import lifespan

app = FastAPI(lifespan=lifespan)
app.mount("/showcase", StaticFiles(directory="showcase", html=True))
app.mount("/", local)
