/**
 * Модель Острова. Центральная сущность игрового мира.
 */
import { Population } from './Population.js';

export class Island {
    constructor(id, name) {
        this.id = id;
        this.name = name;
        this.warehouse = {}; // { 'Зерно': 100, 'Металл': 50 }
        this.populations = []; // Массив объектов Population
        this.productions = []; // Работающие предприятия
        
        this.money = 0; // Личный бюджет острова (если нужно)
    }

    addResource(resourceName, amount) {
        if (!this.warehouse[resourceName]) this.warehouse[resourceName] = 0;
        this.warehouse[resourceName] += amount;
    }

    getResourceCount(resourceName) {
        return this.warehouse[resourceName] || 0;
    }

    // Один шаг времени для острова
    tick() {
        // 1. Потребление
        this.populations.forEach(pop => pop.consume(this.warehouse));
        
        // 2. Производство
        this.productions.forEach(prod => prod.work(this));
    }
}
