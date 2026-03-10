
# app.py — استبدل الملف القديم بهذا الملف
from flask import Flask, request, jsonify, send_from_directory, abort
import sqlite3, os, urllib.parse
from datetime import datetime

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DB_PATH = os.path.join(BASE_DIR, 'orders.db')
STATIC_FOLDER = BASE_DIR  # حيث ملف index.html موجود في نفس المجلد

app = Flask(__name__, static_folder=STATIC_FOLDER, static_url_path='')

# تهيئة قاعدة البيانات إذا لم تكن موجودة
def init_db():
    if not os.path.exists(DB_PATH):
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute('''
            CREATE TABLE orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                email TEXT,
                phone TEXT,
                package TEXT,
                method TEXT,
                status TEXT,
                created_at TEXT
            )
        ''')
        conn.commit()
        conn.close()
        print("[init] created orders.db")

@app.route('/', methods=['GET'])
def index():
    # Serve index.html from current folder
    index_path = os.path.join(STATIC_FOLDER, 'index.html')
    if os.path.exists(index_path):
        return send_from_directory(STATIC_FOLDER, 'index.html')
    return "<h3>index.html not found — ضع ملف index.html في نفس مجلد app.py</h3>", 404

# مثال لإرجاع ملفات ستاتيك (css/js/images) إن احتجت — Flask already serves static files
@app.route('/<path:filename>')
def serve_static(filename):
    file_path = os.path.join(STATIC_FOLDER, filename)
    if os.path.exists(file_path):
        return send_from_directory(STATIC_FOLDER, filename)
    return abort(404)

# API لإنشاء طلب
@app.route('/api/create_order', methods=['POST'])
def create_order():
    data = request.get_json() or {}
    name = data.get('name')
    email = data.get('email')
    phone = data.get('phone')
    package = data.get('package')
    method = data.get('method')

    if not (name and email and phone and package):
        return jsonify({'success': False, 'error': 'بيانات ناقصة'}), 400

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    created_at = datetime.utcnow().isoformat()
    cur.execute('INSERT INTO orders (name,email,phone,package,method,status,created_at) VALUES (?,?,?,?,?,?,?)',
                (name, email, phone, package, method or 'manual', 'pending', created_at))
    conn.commit()
    order_id = cur.lastrowid
    conn.close()

    # روابط تجريبية: في تطبيق حقيقي تأكد من حالة الدفع قبل إعطاء رابط التحميل
    download_link = f'/download/{order_id}'
    support_phone = '201234567890'  # غيّر الرقم هنا لرقم الدعم بتاعك (بدون +)
    wa_text = f"مرحبًا {name}، تم استلام طلبك #{order_id} لباقة {package}. أرسل إيصال الدفع هنا."
    wa_link = 'https://wa.me/' + support_phone + '?text=' + urllib.parse.quote(wa_text)

    return jsonify({'success': True, 'order_id': order_id, 'download_link': download_link, 'whatsapp_link': wa_link})

# صفحة تحميل تجريبية (لا تعطي المحتوى الحقيقي قبل التحقق من الدفع)
@app.route('/download/<int:order_id>')
def download_course(order_id):
    # تحقق من وجود الطلب
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute('SELECT id, name, package, status FROM orders WHERE id = ?', (order_id,))
    row = cur.fetchone()
    conn.close()
    if not row:
        return "<h3>طلب غير موجود</h3>", 404

    # هنا يجب التحقق من حالة الدفع؛ هذا مثال بسيط يعرض صفحة
    return f"""
    <h2>رابط الكورس — طلب #{order_id}</h2>
    <p>الاسم: {row[1]} — الباقة: {row[2]} — الحالة: {row[3]}</p>
    <p>في التطبيق الحقيقي: تحقق من حالة الدفع قبل عرض ملفات الفيديو أو روابط التحميل.</p>
    """

if __name__ == '__main__':
    init_db()
    print("Starting Flask on http://127.0.0.1:5000 — تأكد من تشغيله من مجلد المشروع الذي يحتوي index.html")
    app.run(debug=True, host='127.0.0.1', port=5000)
