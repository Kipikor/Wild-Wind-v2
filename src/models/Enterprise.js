/**
 * Класс Предприятия (Завода) 
 * Поддержка уровней и модернизации
 */
export class Enterprise {
    constructor(id, name, recipe, tier = 'базовое') {
        this.id = id;
        this.name = name;
        this.recipe = recipe; 
        this.tier = tier; // базовое, продвинутое, высшее
        
        this.baseFund = 5000;
        this.fund = this.baseFund;
        
        this.level = 1;
        this.pace = 1;
        this.maxPace = 5; // Базово 5
        this.isActive = true;
        
        this.lastBalance = 0;
        this.theoreticalPositiveDays = 0;

        // Состояние строительства/улучшения
        this.isUpgrading = false;
        this.upgradeStagesDone = 0;
        this.upgradeStagesTotal = 0;
    }

    tick(marketPrices) {
        const simulationPace = this.isActive ? this.pace : 1;
        const cost = this.calculateCost(marketPrices, simulationPace);
        const revenue = this.calculateRevenue(marketPrices, simulationPace);
        const dayBalance = revenue - cost;

        if (this.isActive) {
            if (dayBalance >= 0) {
                this.fund += dayBalance;
                this.lastBalance = dayBalance;

                let dividends = 0;
                if (this.fund > this.baseFund) {
                    dividends = this.fund - this.baseFund;
                    this.fund = this.baseFund; 
                }

                this.updatePace(dayBalance);
                return { produced: true, balance: dayBalance, dividends };
            } else {
                const absLoss = Math.abs(dayBalance);
                if (this.fund >= absLoss) {
                    this.fund -= absLoss;
                    this.lastBalance = dayBalance;
                    this.updatePace(dayBalance);
                    return { produced: true, balance: dayBalance };
                } else {
                    this.isActive = false;
                    this.pace = 0;
                    this.fund = 0; 
                    this.lastBalance = dayBalance;
                    return { produced: false, balance: dayBalance, status: 'BANKRUPT' };
                }
            }
        } else {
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

    // Запуск процесса улучшения
    startUpgrade() {
        if (this.isUpgrading) return false;
        this.isUpgrading = true;
        this.upgradeStagesDone = 0;
        // ТЗ: "расходуются этапы строительства в размере 10 + текущий уровень"
        this.upgradeStagesTotal = 10 + this.level;
        return true;
    }

    // Завершение этапа
    applyUpgradeStep() {
        this.upgradeStagesDone++;
        if (this.upgradeStagesDone >= this.upgradeStagesTotal) {
            this.level++;
            this.maxPace += 3; // ТЗ: "увеличивает максимальный темп производства на 3"
            this.isUpgrading = false;
            this.upgradeStagesDone = 0;
            return true; // Улучшение завершено
        }
        return false;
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
