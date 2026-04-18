/**
 * Класс Предприятия (Завода)
 * Реализует автономную логику: бюджет, темпы производства, теоретический баланс.
 */
export class Enterprise {
    constructor(id, name, recipe) {
        this.id = id;
        this.name = name;
        this.recipe = recipe; // { inputs: [{resource, amount}], outputs: [{resource, amount}] }
        
        this.fund = 5000;
        this.maxFund = 10000;
        this.pace = 1;
        this.maxPace = 5;
        this.isActive = true;
        
        this.lastBalance = 0;
        this.theoreticalPositiveDays = 0;
        
        this.history = []; // Для графиков или логов
    }

    /**
     * Основной цикл работы завода за 1 день
     * @param {Object} marketPrices - текущие цены на рынке { 'Зерно': 10, ... }
     */
    tick(marketPrices) {
        const cost = this.calculateCost(marketPrices, this.isActive ? this.pace : 1);
        const revenue = this.calculateRevenue(marketPrices, this.isActive ? this.pace : 1);
        const dayBalance = revenue - cost;

        if (this.isActive) {
            // Пытаемся закупиться и произвести
            if (this.fund >= cost) {
                this.fund -= cost;
                this.fund += revenue;
                this.lastBalance = dayBalance;

                // Передача избытка острову
                let overflow = 0;
                if (this.fund > this.maxFund) {
                    overflow = this.fund - this.maxFund;
                    this.fund = this.maxFund;
                }

                // Управление темпами (после производственного дня)
                this.updatePace(dayBalance);
                
                return { produced: true, balance: dayBalance, overflow };
            } else {
                // Банкротство: не хватило денег на закупку даже при текущем темпе
                this.isActive = false;
                this.pace = 0;
                this.fund = 0;
                this.lastBalance = dayBalance;
                return { produced: false, balance: dayBalance, status: 'BANKRUPT' };
            }
        } else {
            // Режим простоя: считаем теоретический баланс
            this.lastBalance = dayBalance;
            if (dayBalance > 0) {
                this.theoreticalPositiveDays++;
            } else {
                this.theoreticalPositiveDays = 0;
            }

            if (this.theoreticalPositiveDays >= 5) {
                this.isActive = true;
                this.pace = 1;
                this.theoreticalPositiveDays = 0;
                this.fund = 500; // Стартовый капитал при возрождении (опционально)
            }
            return { produced: false, balance: dayBalance, status: 'IDLE' };
        }
    }

    updatePace(balance) {
        if (balance > 0) {
            if (this.pace < this.maxPace) this.pace++;
        } else if (balance < 0) {
            if (this.pace > 1) {
                this.pace--;
            }
            // Если баланс отрицательный, но темп уже 1, завод просто теряет фонд (см. логику в tick)
        }
    }

    calculateCost(prices, multiplier) {
        return this.recipe.inputs.reduce((total, input) => {
            const price = prices[input.resource] || 0;
            return total + (input.amount * multiplier * price);
        }, 0);
    }

    calculateRevenue(prices, multiplier) {
        return this.recipe.outputs.reduce((total, output) => {
            const price = prices[output.resource] || 0;
            return total + (output.amount * multiplier * price);
        }, 0);
    }
}
