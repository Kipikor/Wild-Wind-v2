import { DataLoader } from './engine/DataLoader.js';
import { World } from './models/World.js';
import { Island } from './models/Island.js';
import { Population } from './models/Population.js';

class GameApp {
    constructor() {
        this.world = new World();
        this.data = null;
        this.state = {
            isPaused: false,
            speed: 1
        };

        this.init();
    }

    async init() {
        console.log("WILD WIND v2: Инициализация...");
        this.addLog("Инициализация миров...");

        const loader = new DataLoader();
        this.data = await loader.loadResources('./Resourse.txt');
        
        // Создаем стартовые острова
        this.setupInitialWorld();

        this.renderResources();
        this.setupEventListeners();
        this.startLoop();
    }

    setupInitialWorld() {
        const port = new Island(1, 'Небесная Гавань');
        
        // Даем стартовые ресурсы на склад
        port.addResource('Зерно', 500);
        port.addResource('Ткань', 200);
        port.addResource('Инструменты', 50);

        // Добавляем стартовых рабочих
        port.populations.push(new Population('Рабочие', 1500));

        this.world.addIsland(port);
        this.addLog(`Создан город: ${port.name}`);
    }

    addLog(message) {
        const logContainer = document.getElementById('logs');
        if (!logContainer) return;
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
        logContainer.prepend(entry);
        if (logContainer.children.length > 5) logContainer.lastChild.remove();
    }

    renderResources() {
        const grid = document.getElementById('res-grid-compact');
        const summary = document.getElementById('island-list');
        if (!grid || !this.data) return;

        grid.innerHTML = '';
        this.data.resources.slice(0, 12).forEach(res => {
            const item = document.createElement('div');
            item.className = 'res-item';
            item.innerHTML = `
                <div class="name" style="font-size: 0.8rem; color: var(--text-dim)">${res.name}</div>
                <div class="price" style="color: var(--accent-gold); font-weight: bold">${res.price} 💰</div>
            `;
            grid.appendChild(item);
        });

        // Отображение списка островов
        if (summary) {
            summary.innerHTML = '<h3>Ваши Острова</h3>';
            this.world.islands.forEach(isl => {
                const div = document.createElement('div');
                div.className = 'stat-item';
                div.style.marginBottom = '10px';
                div.style.width = '100%';
                div.innerHTML = `<span>🏝️ ${isl.name}</span> <span style="margin-left: auto">👥 ${isl.populations[0].count}</span>`;
                summary.appendChild(div);
            });
        }
    }

    setupEventListeners() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelector('.nav-btn.active').classList.remove('active');
                btn.classList.add('active');
                this.switchView(btn.dataset.view);
            });
        });

        document.getElementById('btn-pause').addEventListener('click', () => this.setPaused(true));
        document.getElementById('btn-play').addEventListener('click', () => this.setPaused(false, 1));
        document.getElementById('btn-fast').addEventListener('click', () => this.setPaused(false, 3));
    }

    switchView(viewId) {
        const title = document.getElementById('view-title');
        const desc = document.querySelector('.view-description');
        const views = {
            overview: { title: 'Небесная Гавань', desc: 'Центральный узел вашей цивилизации в облаках.' },
            market: { title: 'Мировой Рынок', desc: 'Цены на товары и торговые пути между островами.' },
            production: { title: 'Индустрия', desc: 'Управление фабриками, шахтами и плантациями.' },
            logistics: { title: 'Флот', desc: 'Ваши дирижабли и транспортные маршруты.' }
        };
        if (views[viewId]) {
            title.textContent = views[viewId].title;
            desc.textContent = views[viewId].desc;
        }
    }

    setPaused(paused, speed = 1) {
        this.state.isPaused = paused;
        this.state.speed = speed;
        document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
        if (paused) document.getElementById('btn-pause').classList.add('active');
        else if (speed === 1) document.getElementById('btn-play').classList.add('active');
        else document.getElementById('btn-fast').classList.add('active');
    }

    startLoop() {
        setInterval(() => {
            if (!this.state.isPaused) this.tick();
        }, 1000 / this.state.speed);
    }

    tick() {
        const update = this.world.tick();
        document.getElementById('game-date').querySelector('.value').textContent = `День ${update.day}, Весна`;
        
        // Обновляем деньги и население на табло
        document.getElementById('global-money').querySelector('.value').textContent = update.money.toLocaleString();
        
        const totalPop = this.world.islands.reduce((acc, isl) => acc + isl.populations.reduce((p, c) => p + c.count, 0), 0);
        document.getElementById('global-population').querySelector('.value').textContent = totalPop.toLocaleString();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new GameApp();
});
