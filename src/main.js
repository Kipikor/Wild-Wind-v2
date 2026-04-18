import { DataLoader } from './engine/DataLoader.js';
import { Enterprise } from './models/Enterprise.js';

class GameApp {
    constructor() {
        this.factory = null;
        this.data = null;
        this.day = 1;
        this.state = {
            isPaused: false,
            speed: 1,
            tickInterval: null
        };

        this.init();
    }

    async init() {
        console.log("WILD WIND Test Bench: Инициализация...");
        this.addLog("Загрузка данных и создание завода...");

        const loader = new DataLoader();
        this.data = await loader.loadResources('./Resourse.txt');
        
        // Создаем тестовое предприятие (Посевы)
        // Рецепт из Resourse.txt: 10 инструментов = 150 Зерно. 
        // Добавим рабочих как затраты, если они есть в ТЗ.
        // Давай возьмем пример из твоего ТЗ: 5 рабочих + 1 инструмент = 5 зерна
        const grainRecipe = {
            inputs: [
                { resource: 'Рабочие', amount: 5 },
                { resource: 'Инструменты', amount: 1 }
            ],
            outputs: [
                { resource: 'Зерно', amount: 5 }
            ]
        };

        this.factory = new Enterprise(1, 'Зерновая Ферма', grainRecipe);

        this.setupEventListeners();
        this.startLoop();
        this.updateUI();
    }

    addLog(message, isFactory = false) {
        const id = isFactory ? 'factory-logs' : 'logs';
        const logContainer = document.getElementById(id);
        if (!logContainer) return;
        
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.textContent = `[День ${this.day}] ${message}`;
        logContainer.prepend(entry);
        if (logContainer.children.length > 50) logContainer.lastChild.remove();
    }

    setupEventListeners() {
        // Управление временем
        document.getElementById('btn-pause').onclick = () => this.setSpeed(0);
        document.getElementById('btn-play-1').onclick = () => this.setSpeed(1);
        document.getElementById('btn-play-5').onclick = () => this.setSpeed(5);
        document.getElementById('btn-play-10').onclick = () => this.setSpeed(10);
        
        // Перезагрузка
        document.getElementById('btn-reboot').onclick = () => {
                   window.location.reload(); // Простейший способ обновить всё, включая скрипты и конфиги
        };
    }

    setSpeed(speed) {
        this.state.isPaused = (speed === 0);
        this.state.speed = speed;
        
        document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
        if (speed === 0) document.getElementById('btn-pause').classList.add('active');
        if (speed === 1) document.getElementById('btn-play-1').classList.add('active');
        if (speed === 5) document.getElementById('btn-play-5').classList.add('active');
        if (speed === 10) document.getElementById('btn-play-10').classList.add('active');

        this.startLoop();
    }

    startLoop() {
        if (this.state.tickInterval) clearInterval(this.state.tickInterval);
        if (this.state.isPaused) return;

        this.state.tickInterval = setInterval(() => {
            this.tick();
        }, 1000 / this.state.speed);
    }

    tick() {
        this.day++;

        // Собираем цены из инпутов
        const prices = {
            'Зерно': parseFloat(document.getElementById('price-grain').value),
            'Инструменты': parseFloat(document.getElementById('price-tools').value),
            'Рабочие': parseFloat(document.getElementById('price-labor').value)
        };

        // Запускаем цикл завода
        const result = this.factory.tick(prices);
        
        // Логируем
        if (result.produced) {
            this.addLog(`Производство ОК. Баланс: ${result.balance.toFixed(2)}. Темп: ${this.factory.pace}`, true);
        } else if (result.status === 'IDLE') {
            this.addLog(`Простой. Теор. баланс: ${result.balance.toFixed(2)}. Дней в плюсе: ${this.factory.theoreticalPositiveDays}`, true);
        } else if (result.status === 'BANKRUPT') {
            this.addLog(`БАНКРОТСТВО! Фонд исчерпан.`, true);
        }

        this.updateUI();
    }

    updateUI() {
        document.getElementById('fact-active').textContent = this.factory.isActive ? 'Работает' : 'Простой';
        document.getElementById('fact-pace').textContent = this.factory.pace;
        
        // Обновление фонда
        const fundText = document.getElementById('fact-fund-text');
        const fundBar = document.getElementById('fact-fund-bar');
        fundText.textContent = `${Math.floor(this.factory.fund).toLocaleString()} / ${this.factory.baseFund.toLocaleString()}`;
        const percent = (this.factory.fund / this.factory.baseFund) * 100;
        fundBar.style.width = `${percent}%`;

        document.getElementById('fact-balance').textContent = this.factory.lastBalance.toFixed(2);
        
        const balanceEl = document.getElementById('fact-balance');
        balanceEl.style.color = this.factory.lastBalance >= 0 ? '#4CAF50' : '#f44336';

        // Детализация баланса
        const prices = {
            'Зерно': parseFloat(document.getElementById('price-grain').value),
            'Инструменты': parseFloat(document.getElementById('price-tools').value),
            'Рабочие': parseFloat(document.getElementById('price-labor').value)
        };

        const multiplier = this.factory.isActive ? this.factory.pace : 1;
        this.renderBreakdown('details-inputs', this.factory.recipe.inputs, prices, multiplier, true);
        this.renderBreakdown('details-outputs', this.factory.recipe.outputs, prices, multiplier, false);
    }

    renderBreakdown(containerId, items, prices, multiplier, isCost) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        items.forEach(item => {
            const price = prices[item.resource] || 0;
            const amount = item.amount * multiplier;
            const total = amount * price;

            const div = document.createElement('div');
            div.className = 'detail-item';
            div.innerHTML = `
                <span>${item.resource} <small class="val">x${amount}</small></span>
                <span class="money" style="color: ${isCost ? '#ff6b6b' : '#51cf66'}">
                    ${isCost ? '-' : '+'}${total.toFixed(0)}
                </span>
            `;
            container.appendChild(div);
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new GameApp();
});
