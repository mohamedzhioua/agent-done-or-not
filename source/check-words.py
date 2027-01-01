# Every line of output in story.js must be in run.txt, word for word. Spaces do not count, and a number may be cut with "…".
import pathlib, re, sys
d = pathlib.Path(sys.argv[1]); run = re.sub(r'\s+', '', (d / 'run.txt').read_text(encoding='utf-8')); story = (d / 'story.js').read_text(encoding='utf-8'); bad = n = 0
for text in re.findall(r"\[[\d.]+, '((?:[^'\\]|\\.)*)', '(?:dim|bad|warn|good)'", story):
    text = text.replace("\\'", "'")
    for part in re.split(r'…|(?:before|after) the fix|(?=ℹ)|^\$ ', text):
        part = re.sub(r'\s+', '', part)
        if not part or part.startswith('Theydidnotchange'): continue
        n += 1
        if part not in run: bad += 1; sys.stdout.buffer.write(f'NOT IN THE RUN: {part}\n'.encode())
print(n, 'parts checked,', bad, 'missing'); sys.exit(bool(bad))
