/**
 * Глобальный мир. Хранит все острова и управляет временем.
 */
export class World {
    constructor() {
        this.islands = [];
        this.day = 1;
        this.money = 1500; // Глобальный капитал игрока (если есть)
        this.globalPriceHistory = {}; 
    }

    addIsland(island) {
        this.islands.push(island);
    }

    tick() {
        this.day++;
        this.islands.forEach(island => island.tick());
        
        // Здесь можно добавить события (бури, налоги и т.д.)
        return {
            day: this.day,
            money: this.money
        };
    }
}
