import io
import sys
import torch
import shutil
import tempfile
from pathlib import Path
from contextlib import redirect_stdout
from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

# Gerekli importlar
from transformers import AutoModel, AutoTokenizer

# --- Sunucu Tanımı ---
app = FastAPI(
    title="DeepSeek OCR API",
    description="DeepSeek OCR modeli ile belge işleme API'si",
    version="3.0.0",
)

# CORS middleware ekle
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static dosyaları serve et
app.mount("/static", StaticFiles(directory="static"), name="static")

# --- Model ve Tokenizer Yükleme ---
MODEL_NAME = 'deepseek-ai/DeepSeek-OCR'
tokenizer = None
model = None

print("OCR modeli ve tokenizer yükleniyor... Lütfen bekleyin.")

try:
    if not torch.cuda.is_available():
        raise RuntimeError("Bu yapılandırma için bir CUDA özellikli GPU gereklidir.")
    
    print(f"Kullanılacak cihaz: cuda")
    
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, trust_remote_code=True)
    
    model = AutoModel.from_pretrained(
        MODEL_NAME,
        trust_remote_code=True,
        use_safetensors=True,
        torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16,
        device_map="auto"
    )
    
    model = model.eval()
    print("Model başarıyla yüklendi.")

except Exception as e:
    print(f"Model yüklenirken kritik bir hata oluştu: {e}")
    import traceback
    traceback.print_exc()

# --- API Endpoint'leri ---

@app.get("/", response_class=HTMLResponse)
async def read_root():
    with open("static/index.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy" if model and tokenizer else "unhealthy",
        "model_loaded": model is not None,
        "tokenizer_loaded": tokenizer is not None
    }

@app.post("/api/ocr")
async def perform_ocr(
    file: UploadFile = File(...),
    prompt: str = Form(default="<image>\n<|grounding|>Convert the document to markdown.")
):
    if not model or not tokenizer:
        raise HTTPException(status_code=503, detail="Model henüz yüklenmedi.")

    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Sadece resim dosyaları kabul edilir.")

    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_file_path = Path(temp_dir) / file.filename
            with open(temp_file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Stdout'u yakalayarak modelin çıktısını al
            captured_output = io.StringIO()
            
            # Model çıktısını yakala
            with redirect_stdout(captured_output):
                result = model.infer(
                    tokenizer, 
                    prompt=prompt, 
                    image_file=str(temp_file_path),
                    output_path=temp_dir,
                    base_size=1024, 
                    image_size=640, 
                    crop_mode=True, 
                    save_results=False 
                )
            
            # Yakalanan çıktıyı al
            extracted_text = captured_output.getvalue().strip()
            
            # Eğer model bir değer döndürüyorsa onu kullan
            if result and isinstance(result, str) and result.strip():
                extracted_text = result
            
            # Eğer hala boşsa, alternatif bir yaklaşım dene
            if not extracted_text:
                # Output path'de bir sonuç dosyası olabilir
                output_files = list(Path(temp_dir).glob("*.txt"))
                if output_files:
                    with open(output_files[0], "r", encoding="utf-8") as f:
                        extracted_text = f.read()
            
            return {
                "success": True,
                "filename": file.filename,
                "prompt": prompt,
                "text": extracted_text if extracted_text else "OCR sonucu alınamadı."
            }
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

if __name__ == "__main__":
    import uvicorn
    import socket
    
    # IP adresini otomatik bul ve göster
    def get_local_ip():
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            s.close()
            return ip
        except:
            return "127.0.0.1"
    
    local_ip = get_local_ip()
    print("\n" + "="*60)
    print(f"🚀 DeepSeek OCR API Başlatılıyor...")
    print(f"📍 Yerel Erişim: http://localhost:8000")
    print(f"🌐 Ağ Erişimi: http://{local_ip}:8000")
    print("="*60 + "\n")
    
    uvicorn.run(app, host="0.0.0.0", port=8000)