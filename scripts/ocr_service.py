import os
import sys
import json
from flask import Flask, request, jsonify
from paddleocr import PaddleOCR
import cv2
import numpy as np

app = Flask(__name__)

# PaddleOCR initialize (Türkçe ve İngilizce destekli)
ocr = PaddleOCR(use_angle_cls=True, lang='tr')

def preprocess_image(image_bytes):
    # OpenCV ile ön işleme
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    # 1. Gri tonlama
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # 2. Gürültü azaltma
    denoised = cv2.fastNlMeansDenoising(gray, h=10)
    
    # 3. Kontrast artırma (CLAHE)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    enhanced = clahe.apply(denoised)
    
    # 4. Keskinleştirme
    kernel = np.array([[-1,-1,-1], [-1,9,-1], [-1,-1,-1]])
    sharpened = cv2.filter2D(enhanced, -1, kernel)
    
    return sharpened

@app.route('/ocr', methods=['POST'])
def perform_ocr():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400
    
    file = request.files['image']
    img_bytes = file.read()
    
    # Ön işleme (Opsiyonel: PaddleOCR kendi içinde de yapar ama OpenCV ek kontrol sağlar)
    processed_img = preprocess_image(img_bytes)
    
    # PaddleOCR Inference
    # Not: processed_img yerine orijinali de verilebilir, PaddleOCR oldukça robusttur.
    result = ocr.ocr(img_bytes, cls=True)
    
    # Sonuçları düzenle
    lines = []
    layout = []
    
    for idx in range(len(result)):
        res = result[idx]
        if res:
            for line in res:
                box = line[0] # Bounding box
                text = line[1][0] # Metin
                score = line[1][1] # Güven skoru
                lines.append(text)
                layout.append({
                    "text": text,
                    "confidence": float(score),
                    "box": box
                })
    
    return jsonify({
        "lines": lines,
        "layout": layout
    })

if __name__ == '__main__':
    print("PaddleOCR Microservice is running on port 5001...")
    app.run(host='0.0.0.0', port=5001)
