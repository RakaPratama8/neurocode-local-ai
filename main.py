from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import requests
from pydantic import BaseModel

app = FastAPI(title="NeuroCode AI Backend", description="FastAPI server powered by Ollama qwen2.5-coder")

# Enable CORS for frontend web application integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the frontend web application studio
app.mount("/ui", StaticFiles(directory="frontend", html=True), name="frontend")

class CodeInput(BaseModel):
    code: str

@app.get("/")
def home():
    return {
        "Hello": "World!",
        "web_studio": "http://127.0.0.1:8000/ui"
    }
    
@app.get("/bot")
def bot():
    return{
        "message": "hello from bot"
    }
    
@app.get("/bot/code")
def hello_bot():
    q = """
    You are a helpful code assistant that explain an easy and simple explanation about programming.
    User: Say hello to Raka
    
    Assistant: Hello Raka
    """

    response = requests.post("http://127.0.0.1:11434/v1/chat/completions", json={
        "model": "qwen2.5-coder:3b",
        "messages": [{"role": "user", "content": q}]
    })
    
    
    return {
        "message": response.json()["choices"][0]["message"]["content"]
    }
    
@app.post("/bot/code")
async def explain_code(code: CodeInput):
    if code.code == None:
        return {
            "message": "Please provide a code"
        }
    else:
        response = requests.post("http://127.0.0.1:11434/v1/chat/completions", json={
            "model": "qwen2.5-coder:3b",
            "messages": [
                {
                    "role": "system", 
                    "content": "You are a helpful code assistant that explain an easy and simple explanation about programming. Explain it in simple terms. Keep it short and simple."
                },
                {
                    "role": "user", 
                    "content": code.code
                }
            ]
        })

    return {
        "message": response.json()["choices"][0]["message"]["content"]
    }