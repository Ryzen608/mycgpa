from flask import Flask, request, jsonify, send_from_directory, render_template
import os
import re
from werkzeug.utils import secure_filename
import pdfplumber

app = Flask(__name__, static_folder='static', template_folder='templates')
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
ALLOWED_EXTENSIONS = {'pdf'}

# grade to point mapping (assumption)
GRADE_POINTS = {
    'S': 10,
    'A': 9,
    'B': 8,
    'C': 7,
    'D': 6,
    'E': 5,
    'F': 0,
    'O': 10  # some systems use O for outstanding
}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/semesters')
def semesters_page():
    """Page where users enter semester SGPAs to compute cumulative CGPA (simple average or weighted if credits provided)."""
    return render_template('semesters.html')


@app.route('/api/calculate', methods=['POST'])
def calculate():
    """Expects JSON: { "subjects": [ {"grade": "A", "credits": 3}, ... ] }
    Returns: { "cgpa": 9.23, "total_credits": 24 }
    """
    data = request.get_json()
    if not data or 'subjects' not in data:
        return jsonify({'error': 'Invalid request, expected JSON with subjects list.'}), 400

    subjects = data['subjects']
    total_points = 0.0
    total_credits = 0.0

    for s in subjects:
        grade = str(s.get('grade', '')).strip().upper()
        try:
            credits = float(s.get('credits', 0))
        except Exception:
            return jsonify({'error': f'Invalid credits value for subject: {s}'}), 400

        if credits < 0:
            return jsonify({'error': 'Credits must be non-negative.'}), 400

        if grade == '':
            # skip or treat as 0
            continue

        if grade not in GRADE_POINTS:
            return jsonify({'error': f'Unknown grade: {grade}. Known grades: {list(GRADE_POINTS.keys())}'}), 400

        gp = GRADE_POINTS[grade]
        total_points += gp * credits
        total_credits += credits

    if total_credits == 0:
        return jsonify({'error': 'Total credits are zero. Add subjects with credits.'}), 400

    cgpa = total_points / total_credits
    return jsonify({'cgpa': round(cgpa, 2), 'total_credits': total_credits, 'total_points': round(total_points, 2)})


@app.route('/api/upload', methods=['POST'])
def upload_pdf():
    """Accepts form-data with file field 'file'. Extracts text and tries to parse grades and credits."""
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        # Extract text
        try:
            text = ''
            with pdfplumber.open(filepath) as pdf:
                for p in pdf.pages:
                    page_text = p.extract_text() or ''
                    text += '\n' + page_text
        except Exception as e:
            return jsonify({'error': 'Failed to extract PDF text', 'details': str(e)}), 500

        # Attempt to parse grade entries - best-effort
        # Strategy: look for grade letters (S,A,B,C,D,E,F,O) and nearby numbers (credits)
        pattern_grade = re.compile(r'\b([SABCD EFO])\b'.replace(' ', ''), re.IGNORECASE)
        # Simpler: find all single-letter grades in text
        grades_found = []

        # Tokenize by lines and try to find grade and credit in each line
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        parsed = []
        grade_letters = set(GRADE_POINTS.keys())

        for ln in lines:
            # find grade letter occurrences
            # find tokens like 'S', 'A', 'B' as whole words
            tokens = re.findall(r"\b[A-Za-z]\b", ln)
            # find numbers in the line (credits)
            numbers = re.findall(r"\d+(?:\.\d+)?", ln)

            found_grade = None
            for t in tokens:
                ut = t.upper()
                if ut in grade_letters:
                    found_grade = ut
                    break

            if found_grade:
                # pick a credit number if present (take first)
                credit = float(numbers[0]) if numbers else 1.0
                parsed.append({'grade': found_grade, 'credits': credit, 'line': ln})

        # fallback: if no parsed entries, try a global search for patterns like 'S 3' or '3 S'
        if not parsed:
            # pattern: grade followed by number
            p1 = re.findall(r'\b([SABCD EFO])\b\s*(\d+(?:\.\d+)?)'.replace(' ', ''), text, re.IGNORECASE)
            for g, c in p1:
                parsed.append({'grade': g.upper(), 'credits': float(c), 'line': f'{g} {c}'})

            # pattern: number followed by grade
            p2 = re.findall(r'(\d+(?:\.\d+)?)\s*\b([SABCD EFO])\b'.replace(' ', ''), text, re.IGNORECASE)
            for c, g in p2:
                parsed.append({'grade': g.upper(), 'credits': float(c), 'line': f'{c} {g}'})

        response = {
            'parsed': parsed,
            'raw_text_preview': '\n'.join(lines[:40])
        }
        return jsonify(response)
    else:
        return jsonify({'error': 'Unsupported file type. Please upload a PDF.'}), 400


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

