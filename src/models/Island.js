/**
 * Класс Острова
 * Управляет складами, казной и строительством
 */
export class Island {
    constructor(id, name) {
        this.id = id;
        this.name = name;
        this.money = 20000;
        this.warehouse = new Map();
        
        // Глобальный статус стройки на острове
        this.isBusyBuilding = false;

        this.warehouse.set('Дерево', 500);
        this.warehouse.set('Инструменты', 100);
        this.warehouse.set('Металл', 50);
        this.warehouse.set('Механизмы', 10);
    }

    // Метод процесса строительства/улучшения
    processUpgrade(enterprise, tierData, marketPrices) {
        if (!enterprise.isUpgrading) return { status: 'idle' };
        
        // Защита от кривых данных в конфиге
        if (!tierData || !tierData.stages) {
            console.error("Ошибка: Данные о стоимости этапа для тира", enterprise.tier, "не найдены!");
            return { status: 'error_config' };
        }

        this.isBusyBuilding = true;
        const stageReq = tierData.stages;
        const laborPrice = marketPrices['Рабочие'] || 1;
        const laborCost = stageReq.labor * laborPrice;
        
        // Проверка денег
        if (this.money < laborCost) return { status: 'waiting_money' };

        // Проверка ресурсов на складе
        for (const res of stageReq.resources) {
            const stock = this.warehouse.get(res.resource) || 0;
            if (stock < res.amount) return { status: 'waiting_resources', missing: res.resource };
        }

        // 2. Если всего хватает - списываем
        this.money -= laborCost;
        for (const res of stageReq.resources) {
            const stock = this.warehouse.get(res.resource);
            this.warehouse.set(res.resource, stock - res.amount);
        }

        // 3. Продвигаем этап в предприятии
        const finished = enterprise.applyUpgradeStep();
        return { 
            status: finished ? 'finished' : 'in_progress', 
            progress: enterprise.upgradeStagesDone,
            total: enterprise.upgradeStagesTotal
        };
    }

    addResource(name, amount) {
        const current = this.warehouse.get(name) || 0;
        this.warehouse.set(name, current + amount);
    }

    setResource(name, amount) {
        this.warehouse.set(name, amount);
    }
}
