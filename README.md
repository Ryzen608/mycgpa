# MyCGPA

Simple CGPA calculator web app.

Features:
- Manual entry: add subjects with Grade and Credits and calculate CGPA.
- PDF upload: best-effort parsing of grades and credits from a PDF transcript; parsed entries can be added to the manual list.

Grade-to-point mapping used (assumption):
- S or O = 10, A = 9, B = 8, C = 7, D = 6, E = 5, F = 0

How to run (Linux):

1. Create a virtual environment and install dependencies

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

2. Run the app

```bash
python app.py
```

3. Open http://127.0.0.1:5000 in your browser.

Notes:
- PDF parsing is best-effort: different universities format transcripts differently. If parsing doesn't detect entries, you can copy entries into the manual form.
- CGPA is calculated as sum(grade_point * credits) / sum(credits).

If you want a different grade mapping or automatic credit detection rules, tell me how your transcript looks and I can tune the parser.
