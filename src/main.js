import { DataLoader } from './engine/DataLoader.js';
import { Enterprise } from './models/Enterprise.js';
import { Island } from './models/Island.js';

class GameApp {
    constructor() {
        this.island = new Island(1, 'Тест-Остров');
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
        
        const grainRecipe = {
            inputs: [{ resource: 'Рабочие', amount: 5 }, { resource: 'Инструменты', amount: 1 }],
            outputs: [{ resource: 'Зерно', amount: 5 }]
        };

        this.factory = new Enterprise(1, 'Зерновая Ферма', grainRecipe, 'base');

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
        document.getElementById('btn-pause').onclick = () => this.setSpeed(0);
        document.getElementById('btn-play-1').onclick = () => this.setSpeed(1);
        document.getElementById('btn-play-5').onclick = () => this.setSpeed(5);
        document.getElementById('btn-play-10').onclick = () => this.setSpeed(10);
        document.getElementById('btn-reboot').onclick = () => window.location.reload();

        // Кнопка улучшения
        document.getElementById('btn-upgrade').onclick = () => {
            if (this.factory.startUpgrade()) {
                this.addLog("Начата модернизация предприятия!", true);
                this.updateUI();
            }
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

    syncIslandResources() {
        // Синхронизация инпутов с объектом острова
        this.island.money = parseFloat(document.getElementById('isl-money').value);
        this.island.setResource('Дерево', parseFloat(document.getElementById('isl-wood').value));
        this.island.setResource('Инструменты', parseFloat(document.getElementById('isl-tools').value));
        this.island.setResource('Металл', parseFloat(document.getElementById('isl-metal').value));
    }

    updateInputsFromIsland() {
        // Синхронизация объекта острова с инпутами (после трат)
        document.getElementById('isl-money').value = Math.floor(this.island.money);
        document.getElementById('isl-wood').value = Math.floor(this.island.warehouse.get('Дерево'));
        document.getElementById('isl-tools').value = Math.floor(this.island.warehouse.get('Инструменты'));
        document.getElementById('isl-metal').value = Math.floor(this.island.warehouse.get('Металл'));
    }

    tick() {
        this.day++;

        // 1. Сбрасываем флаг занятости острова в начале дня
        this.island.isBusyBuilding = false;
        this.syncIslandResources();

        const prices = {
            'Зерно': parseFloat(document.getElementById('price-grain').value),
            'Инструменты': parseFloat(document.getElementById('price-tools').value),
            'Рабочие': parseFloat(document.getElementById('price-labor').value)
        };

        // 2. Процесс стройки
        if (this.factory.isUpgrading) {
            const tierData = this.data.tiers[this.factory.tier];
            const result = this.island.processUpgrade(this.factory, tierData, prices);
            
            if (result.status === 'in_progress') {
                this.addLog(`Прогресс улучшения: ${result.progress}/${result.total}`, true);
            } else if (result.status === 'finished') {
                this.addLog(`УЛУЧШЕНИЕ ЗАВЕРШЕНО! Уровень: ${this.factory.level}, Макс Темп: ${this.factory.maxPace}`, true);
                this.island.isBusyBuilding = false; // Освобождаем
            } else if (result.status === 'waiting_resources') {
                this.addLog(`Стройка приостановлена: нет ресурса ${result.missing}`, true);
            } else if (result.status === 'waiting_money') {
                this.addLog(`Стройка приостановлена: нет денег на зарплаты`, true);
            }
        }

        // 3. Цикл завода
        const result = this.factory.tick(prices);
        if (result.status === 'BANKRUPT') {
            this.addLog(`БАНКРОТСТВО! Фонд исчерпан.`, true);
        }

        this.updateInputsFromIsland();
        this.updateUI();
    }

    updateUI() {
        const upgradeBtn = document.getElementById('btn-upgrade');
        upgradeBtn.disabled = this.factory.isUpgrading;
        upgradeBtn.style.opacity = this.factory.isUpgrading ? 0.5 : 1;
        upgradeBtn.textContent = this.factory.isUpgrading ? 'ИДЕТ СТРОЙКА...' : 'Улучшить (+3 макс. темп)';
        document.getElementById('fact-active').textContent = this.factory.isActive ? 'Работает' : 'Простой';
        document.getElementById('fact-pace').textContent = this.factory.pace;
        document.getElementById('fact-level').textContent = `Lvl ${this.factory.level}`;
        document.getElementById('fact-max-pace').textContent = this.factory.maxPace;
        
        // Фонд
        const fundText = document.getElementById('fact-fund-text');
        const fundBar = document.getElementById('fact-fund-bar');
        fundText.textContent = `${Math.floor(this.factory.fund).toLocaleString()} / ${this.factory.baseFund.toLocaleString()}`;
        fundBar.style.width = `${(this.factory.fund / this.factory.baseFund) * 100}%`;

        // Строительство
        const buildStatus = document.getElementById('build-status');
        if (this.factory.isUpgrading) {
            buildStatus.style.display = 'block';
            const percent = (this.factory.upgradeStagesDone / this.factory.upgradeStagesTotal) * 100;
            document.getElementById('build-percent').textContent = Math.floor(percent);
            document.getElementById('build-progress-bar').style.width = `${percent}%`;
        } else {
            buildStatus.style.display = 'none';
        }

        // Баланс
        const balanceEl = document.getElementById('fact-balance');
        balanceEl.textContent = this.factory.lastBalance.toFixed(2);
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
