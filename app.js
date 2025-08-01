 import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
    import {
      getDatabase, ref, push, get, remove, update, onValue
    } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
    import {
      getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged
    } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";


 const firebaseConfig = {
    apiKey: "AIzaSyCKS0MJo9zM_uui6bmNAZdUczbdlMc-TlQ",
    authDomain: "quiz-app-d3840.firebaseapp.com",
    databaseURL: "https://quiz-app-d3840-default-rtdb.firebaseio.com",
    projectId: "quiz-app-d3840",
    storageBucket: "quiz-app-d3840.firebasestorage.app",
    messagingSenderId: "976859296437",
    appId: "1:976859296437:web:d7f74aaf56e4111f8004fc",
    measurementId: "G-H0GCYNP76S"
  };

    const app = initializeApp(firebaseConfig);
    const db = getDatabase(app);
    const auth = getAuth(app);

    // Elements
    const loginBtn = document.getElementById("loginBtn");
    const registerBtn = document.getElementById("registerBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const authMessage = document.getElementById("authMessage");
    const addForm = document.getElementById("addForm");
    const addSuccess = document.getElementById("addSuccess");
    const editableSection = document.getElementById("editableQuestions");
    const leaderboard = document.getElementById("leaderboard");
    const quizContainer = document.getElementById("quizContainer");
    const scoreBox = document.getElementById("scoreBox");
    const quizCategory = document.getElementById("quizCategory");
    const startQuizBtn = document.getElementById("startQuiz");
 // Auth Events
    loginBtn.onclick = async () => {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
   try {
        await signInWithEmailAndPassword(auth, email, password);
        authMessage.textContent = "✅ Logged in.";
      } catch (err) {
        authMessage.textContent = "❌ " + err.message;
      }
    };

    registerBtn.onclick = async () => {
      const email = document.getElementById("email").value;
      const password = document.getElementById("password").value;
      try {
        await createUserWithEmailAndPassword(auth, email, password);
        authMessage.textContent = "✅ Registered.";
      } catch (err) {
        authMessage.textContent = "❌ " + err.message;
      }
    };

    logoutBtn.onclick = async () => {
      await signOut(auth);
      authMessage.textContent = "👋 Logged out.";
    };

    onAuthStateChanged(auth, (user) => {
      const isLoggedIn = !!user;
      document.getElementById("addQuizSection").style.display = isLoggedIn ? "block" : "none";
      editableSection.style.display = isLoggedIn ? "block" : "none";
      logoutBtn.classList.toggle("hidden", !isLoggedIn);
    });

    // Add Question
    addForm.onsubmit = async (e) => {
      e.preventDefault();
      const category = addForm.category.value.trim().toLowerCase();
      const question = addForm.question.value;
      const options = [addForm.option1.value, addForm.option2.value, addForm.option3.value, addForm.option4.value];
      const answer = addForm.answer.value;

await push(ref(db, `quizzes/${category}`), { question, options, answer });
      addSuccess.classList.remove("hidden");
      setTimeout(() => addSuccess.classList.add("hidden"), 3000);
      addForm.reset();
      renderEditableQuestions(category);
    };
// Render Quiz
    startQuizBtn.onclick = async () => {
      const category = quizCategory.value;
      if (!category) return alert("Select a category");
      const snap = await get(ref(db, `quizzes/${category}`));
      if (!snap.exists()) {
        quizContainer.innerHTML = "❌ No questions.";
        quizContainer.classList.remove("hidden");
        return;
      }
            const data = Object.entries(snap.val());
      quizContainer.innerHTML = "";
      data.forEach(([id, q], i) => {
        quizContainer.innerHTML += `
          <div class="border p-3 rounded">
            <p class="font-semibold">${i + 1}. ${q.question}</p>
            ${q.options.map(opt => `
              <label class="block"><input type="radio" name="q${i}" value="${opt}" class="mr-2" /> ${opt}</label>
            `).join("")}
          </div>
        `;
      });
      quizContainer.innerHTML += `
        <button id="submitQuiz" class="bg-green-600 text-white px-4 py-2 rounded mt-4">Submit Quiz</button>
      `;
      quizContainer.classList.remove("hidden");

      document.getElementById("submitQuiz").onclick = () => {
        let score = 0;
        data.forEach(([_, q], i) => {
          const selected = document.querySelector(`input[name="q${i}"]:checked`);
          if (selected?.value === q.answer) score++;
        });
scoreBox.textContent = `🎉 You scored ${score} / ${data.length}`;
        scoreBox.classList.remove("hidden");
        push(ref(db, "scores"), {
          name: auth.currentUser?.email || "Anonymous",
          score
        });
      };
    };
// Leaderboard
    onValue(ref(db, "scores"), (snap) => {
      leaderboard.innerHTML = `<h3 class="text-xl font-bold text-indigo-600 mb-2">🏆 Leaderboard</h3>`;
      if (!snap.exists()) {
        leaderboard.innerHTML += "<p>No scores yet.</p>";
        return;
      }
      const top = Object.values(snap.val()).sort((a, b) => b.score - a.score).slice(0, 10);
      top.forEach((s, i) => {
        leaderboard.innerHTML += `<p>${i + 1}. ${s.name} - ${s.score}</p>`;
      });
    });
    // Edit/Delete
    window.renderEditableQuestions = async (category) => {
      const snap = await get(ref(db, `quizzes/${category}`));
      if (!snap.exists()) {
        editableSection.innerHTML = "No questions.";
        return;
      }
      editableSection.innerHTML = `<h3 class="text-xl font-bold text-indigo-600 mb-2">✏️ Manage ${category}</h3>`;
      Object.entries(snap.val()).forEach(([id, q]) => {
        editableSection.innerHTML += `
          <div class="border p-3 rounded mb-2">
            <input class="border w-full mb-2 p-1" id="q-${id}" value="${q.question}" />
            <button class="bg-yellow-500 text-white px-2 py-1 rounded mr-2" onclick="updateQuestion('${category}', '${id}')">Update</button>
            <button class="bg-red-600 text-white px-2 py-1 rounded" onclick="deleteQuestion('${category}', '${id}')">Delete</button>
          </div>
        `;
      });
      };

    window.updateQuestion = async (category, id) => {
      const input = document.getElementById(`q-${id}`);
      if (!input.value.trim()) return alert("Empty question.");
      await update(ref(db, `quizzes/${category}/${id}`), { question: input.value.trim() });
      alert("✅ Updated.");
    };

window.deleteQuestion = async (category, id) => {
      if (!confirm("Delete this question?")) return;
      await remove(ref(db, `quizzes/${category}/${id}`));
      alert("🗑️ Deleted.");
      renderEditableQuestions(category);
    };