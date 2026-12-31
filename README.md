# InterviewAI

An AI mock interview web app. Practise interview questions, get instant feedback and see a performance report. The AI runs locally with Ollama.

## Features

- Register and log in (JWT, Argon2 password hashing)
- AI questions based on role, type, experience and difficulty
- Feedback on each answer, with follow-up questions
- End-of-interview report
- Pixel-game themed interface

## Tech stack

HTML, CSS, JavaScript, Python FastAPI, PostgreSQL, SQLAlchemy, Ollama (llama3.2)

## Setup

You need Python, PostgreSQL, [Ollama](https://ollama.com) and VS Code with Live Server.

1. Clone the repository and get the model:

   ```powershell
   git clone https://github.com/Keshav18-Codes/InterviewAI.git
   cd InterviewAI
   ollama pull llama3.2
   ```

2. Create a PostgreSQL database named `interviewai_db`.

3. Create `backend/.env`:

   ```
   DB_USER=postgres
   DB_PASSWORD=your_database_password
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=interviewai_db
   JWT_SECRET=a_long_random_string
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=60
   ```

4. Start the backend:

   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```

5. Open `index.html` with Live Server (port 5500).

API documentation: http://127.0.0.1:8000/docs

## Note

AI feedback is for practice and can be wrong.