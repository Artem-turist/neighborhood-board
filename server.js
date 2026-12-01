/**
 * Практична робота №14: Node.js клієнт-серверна взаємодія
 * Варіант 18: Дошка сусідських оголошень
 * Ендпоінти:
 *   GET  /api/posts       - список усіх оголошень
 *   GET  /api/posts/:id   - одне оголошення або 404
 *   POST /api/posts       - додавання нового оголошення
 */

const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware для розбору JSON у тілі запитів (POST)
app.use(express.json());

// Дозволяємо CORS (на випадок, якщо хтось тестує через Live Server 127.0.0.1:5500)
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
});

// Крок 7: Роздача статичних файлів застосунку (HTML, CSS, JS) з поточної папки
app.use(express.static(path.join(__dirname, '.')));

// Крок 4: Початковий масив оголошень нашого домену
let posts = [
    {
        id: 21,
        title: "Продам велосипед дорослий",
        category: "Віддам / Продам",
        description: "Велосипед у відмінному технічному стані, нові покришки, 21 швидкість.",
        daysAgo: 0,
        badgeClass: "tag--forsale"
    },
    {
        id: 22,
        title: "Знайдено ключі біля під’їзду №3",
        category: "Бюро знахідок",
        description: "Зв’язка з трьох ключів та синім брелоком. Звертатися у 42 кв.",
        daysAgo: 4,
        badgeClass: "tag--lost"
    },
    {
        id: 23,
        title: "Сантехнічні роботи будь-якої складності",
        category: "Послуги",
        description: "Швидко та якісно. Заміна кранів, труб, встановлення лічильників води.",
        daysAgo: 8,
        badgeClass: "tag--services"
    },
    {
        id: 24,
        title: "Віддам дитячі книги та іграшки",
        category: "Віддам / Продам",
        description: "Книги для дітей дошкільного віку, стан хороший. Самовивіз.",
        daysAgo: 12,
        badgeClass: "tag--forsale"
    },
    {
        id: 25,
        title: "Ремонт побутової техніки",
        category: "Послуги",
        description: "Ремонт пральних машин, бойлерів, електроплит з виїздом майстра.",
        daysAgo: 16,
        badgeClass: "tag--services"
    },
    {
        id: 26,
        title: "Загублено чорного кота з нашийником",
        category: "Бюро знахідок",
        description: "Кіт відгукується на кличку Барсик. Прохання повернути за винагороду.",
        daysAgo: 20,
        badgeClass: "tag--lost"
    }
];

// ============================================================================
// API ЕНДПОІНТИ (Кроки 5, 6 методички)
// ============================================================================

// Крок 5: GET /api/posts - повертає всі оголошення
app.get('/api/posts', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(posts);
});

// Крок 6: GET /api/posts/:id - повертає одне оголошення або 404
app.get('/api/posts/:id', (req, res) => {
    const targetId = Number(req.params.id);
    const post = posts.find(p => p.id === targetId);

    res.setHeader('Content-Type', 'application/json');
    if (!post) {
        return res.status(404).json({ error: `Оголошення з ID ${targetId} не знайдено` });
    }

    res.status(200).json(post);
});

// Додатково: POST /api/posts - збереження нового оголошення на сервері
app.post('/api/posts', (req, res) => {
    const { title, category, description } = req.body;

    if (!title || !category || !description) {
        return res.status(400).json({ error: "Всі поля обов'язкові для заповнення" });
    }

    const categoryBadgeMap = {
        'Послуги': 'tag--services',
        'Бюро знахідок': 'tag--lost',
        'Віддам / Продам': 'tag--forsale'
    };

    const newPost = {
        id: Date.now(),
        title: title.trim(),
        category,
        description: description.trim(),
        daysAgo: 0,
        badgeClass: categoryBadgeMap[category] || 'tag--services'
    };

    posts.unshift(newPost);
    res.status(201).json(newPost);
});

// Запуск сервера на порту 3000
app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(` Node.js сервер успішно запущено!`);
    console.log(` Вебзастосунок (SPA):  http://localhost:${PORT}`);
    console.log(` API список:           http://localhost:${PORT}/api/posts`);
    console.log(` API деталей (:id):    http://localhost:${PORT}/api/posts/21`);
    console.log(`====================================================`);
});