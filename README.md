# Karatay_internship

Bu proje küçük bir demo/deneme uygulamasıdır. Proje kökünde `main.py` bulunmaktadır ve statik içerik `static/` klasöründe yer alır.

## Hızlı bakış
- Python dosyası: `main.py`
- Bağımlılıklar: `requirements.txt`
- TLS sertifikaları (yerel): `localhost.crt`, `localhost.key`
- Statik dosyalar: `static/` (HTML, CSS, JS)

## Gereksinimler
- Python 3.10+ (mevcut ortamınıza göre uyarlayın)
- Sisteminizde uygun bir CUDA sürümü varsa, `torch` için uygun tekerleği kullanın. `requirements.txt` şu an:

```
torch==2.6.0
transformers==4.46.3
tokenizers==0.20.3
einops
addict
easydict
```

Not: `einops`, `addict`, `easydict` için sürüm sabitlemesi yok; isterseniz sürümleri sabitleyeyim.

## Hızlı kurulum (venv)
Aşağıdaki adımlar projeyi yerel bir sanal ortamda çalıştırmak içindir.

```bash
# proje dizinine gidin
cd /home/osman/Desktop/Projects/Karatay_internship

# sanal ortam oluşturun (venv)
python3 -m venv .venv

# ortamı etkinleştir
source .venv/bin/activate

# pip güncelle (opsiyonel ama önerilir)
python -m pip install --upgrade pip

# bağımlılıkları yükle
pip install -r requirements.txt
```

Eğer GPU destekli Torch gerekiyorsa, pip ile uygun CUDA tekerleğini kurun. Örnek (CUDA 11.8 için):

```bash
# örnek (uygun sürümleri ve URL'leri resmi PyTorch kılavuzundan kontrol edin)
pip install --index-url https://download.pytorch.org/whl/cu118 torch==2.6.0
```

## Çalıştırma
Sanal ortam etkin ise:

```bash
python main.py
```

Uygulama bir web sunucusu başlatıyorsa, tarayıcıdan `http://localhost:PORT` adresine gidin (örn. `index.html` statik dosyası `static/index.html` içindeyse doğrudan açabilirsiniz).

## TLS (yerel geliştirici sertifikası)
Projede `localhost.crt` ve `localhost.key` var — eğer uygulama HTTPS açıyorsa bu dosyaları kullanabilirsiniz. Tarayıcıda güvenli bağlantı için bu sertifikayı manuel eklemeniz gerekebilir (geliştirme amaçlı).

## Öneriler / Next steps
- Eğer CI/Deployment düşünüyorsanız, `requirements.txt` yerine `pyproject.toml` + `pip-tools` ya da `poetry` tercih edilebilir.

## İletişim
Daha fazla değişiklik isterseniz (ör. sürüm sabitleme, örnek çalışma, veya `main.py` için kısa kullanım belgesi) belirtin; hemen ekleyeyim.
