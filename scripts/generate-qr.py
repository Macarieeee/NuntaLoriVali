"""Generate and decode-check the invitation QR. Requires requirements-qr.txt."""
import argparse
from pathlib import Path
from urllib.parse import urlparse
import qrcode
from PIL import Image
import zxingcpp

parser = argparse.ArgumentParser()
parser.add_argument('url', help='Final public HTTPS invitation URL')
parser.add_argument('--output', default='release/qr-invitatie.png')
args = parser.parse_args()
url = urlparse(args.url)
if url.scheme != 'https' or not url.netloc or url.username or url.password:
    parser.error('Use the final public HTTPS URL, without embedded credentials.')
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=1, border=3)
qr.add_data(args.url)
qr.make(fit=True)
image = qr.make_image(fill_color='#94601f', back_color='white').convert('RGB')
image = image.resize((936, 936), Image.Resampling.NEAREST)
decoded = zxingcpp.read_barcode(image)
if not decoded or decoded.text != args.url:
    raise RuntimeError('QR decode validation failed.')
path = Path(args.output)
path.parent.mkdir(parents=True, exist_ok=True)
image.save(path)
path.with_suffix('.txt').write_text(args.url + '\n', encoding='utf-8')
print(f'{path}: 936x936, correction M, border 3 modules, decode verified.')
