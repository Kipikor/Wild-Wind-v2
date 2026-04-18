/**
 * Класс Предприятия (Завода) 
 * Строго по финальным уточнениям ТЗ
 */
export class Enterprise {
    constructor(id, name, recipe) {
        this.id = id;
        this.name = name;
        this.recipe = recipe; 
        
        this.baseFund = 5000;
        this.fund = this.baseFund;
        this.pace = 1;
        this.maxPace = 5;
        this.isActive = true;
        
        this.lastBalance = 0;
        this.theoreticalPositiveDays = 0;
    }

    tick(marketPrices) {
        const simulationPace = this.isActive ? this.pace : 1;
        const cost = this.calculateCost(marketPrices, simulationPace);
        const revenue = this.calculateRevenue(marketPrices, simulationPace);
        const dayBalance = revenue - cost;

        if (this.isActive) {
            if (dayBalance >= 0) {
                // При положительном балансе проверки на банкротство НЕТ
                this.fund += dayBalance;
                this.lastBalance = dayBalance;

                // Излишки передаем острову
                let dividends = 0;
                if (this.fund > this.baseFund) {
                    dividends = this.fund - this.baseFund;
                    this.fund = this.baseFund; 
                }

                this.updatePace(dayBalance);
                return { produced: true, balance: dayBalance, dividends };
            } else {
                // Проверка на банкротство проходит ТОЛЬКО при отрицательном балансе
                const absLoss = Math.abs(dayBalance);
                if (this.fund >= absLoss) {
                    this.fund -= absLoss;
                    this.lastBalance = dayBalance;
                    this.updatePace(dayBalance);
                    return { produced: true, balance: dayBalance };
                } else {
                    // Фондов недостаточно чтобы оплатить убыток - банкрот
                    this.isActive = false;
                    this.pace = 0;
                    this.fund = 0; 
                    this.lastBalance = dayBalance;
                    return { produced: false, balance: dayBalance, status: 'BANKRUPT' };
                }
            }
        } else {
            // Простой: теоретический расчет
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
            }
            return { produced: false, balance: dayBalance, status: 'IDLE' };
        }
    }

    updatePace(balance) {
        if (balance > 0) {
            if (this.pace < this.maxPace) this.pace++;
        } else if (balance < 0) {
            if (this.pace > 1) this.pace--;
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
