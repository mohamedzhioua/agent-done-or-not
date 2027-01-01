# The film of agent-done-or-not

This branch holds the short film in the README, so that cloning and installing the tool stays small. The tool is on the [main branch](https://github.com/mohamedzhioua/agent-done-or-not).

- `scene.webp`: the film in the README. `scene.mp4`: the same as a video. `scene.jpg`: one frame, for people who turned motion off.
- `source/`: the eight pictures (made with AI, by Codex) with their prompts, `story.js` (the words and the times), `film.html` (camera, light and text), and the scripts that take the frames with Chrome.
- `source/run.txt`: the real runs. Every line of output in the film is from there, and `check-words.py` compares them word for word.

To make it again, in `source/`, with Node, Python, ffmpeg and Chrome (set its path in `shoot-one.mjs`):

```bash
python check-words.py .
bash shoot.sh 30 31.4 frames
ffmpeg -framerate 30 -i frames/%04d.jpg -vf "fps=12,scale=900:-1:flags=lanczos,hqdn3d=1.5:1:5:5" -c:v libwebp_anim -quality 46 -compression_level 5 -loop 0 scene.webp
ffmpeg -framerate 30 -i frames/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 21 -movflags +faststart scene.mp4
```

License: [MIT](https://github.com/mohamedzhioua/agent-done-or-not/blob/main/LICENSE), like the code.
