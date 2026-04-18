/**
 * DataLoader - Парсинг кастомного формата ресурсов
 */

export class DataLoader {
    async loadResources(url) {
        try {
            const response = await fetch(url);
            const text = await response.text();
            return this.parse(text);
        } catch (error) {
            console.error("Ошибка загрузки данных:", error);
            return { resources: [], productions: [] };
        }
    }

    parse(text) {
        const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        const data = {
            resources: [],
            productions: [],
            tiers: { base: null, advanced: null, expert: null },
            populationsData: {
                'РАБОЧИЕ': [],
                'ТЕХНИКИ': [],
                'ИНЖЕНЕРЫ': []
            }
        };

        let currentSection = 'resources';
        let currentPop = null;
        let currentTier = null;

        for (const line of lines) {
            // Определение секций
            if (line.startsWith('Производства')) {
                const tierName = line.toLowerCase().includes('базовые') ? 'base' : 
                                 line.toLowerCase().includes('продвинутые') ? 'advanced' : 'expert';
                currentTier = tierName;
                data.tiers[tierName] = { 
                    name: line.trim(),
                    stages: null 
                };
                currentSection = 'productions';
                continue;
            }

            if (line.trim().startsWith('Этап:')) {
                const parts = line.replace('Этап:', '').split(',');
                const stageData = { resources: [], labor: 0 };
                
                parts.forEach(p => {
                    const match = p.trim().match(/(\d+\.?\d*)\s+(.+)/);
                    if (match) {
                        const amount = parseFloat(match[1]);
                        const name = match[2].trim().toLowerCase();
                        if (name.includes('рабочих')) {
                            stageData.labor = amount;
                        } else {
                            stageData.resources.push({ resource: match[2].trim(), amount });
                        }
                    }
                });
                if (currentTier && data.tiers[currentTier]) {
                    data.tiers[currentTier].stages = stageData;
                }
                continue;
            }

            if (line.includes('[РАБОЧИЕ]')) { currentPop = 'РАБОЧИЕ'; currentSection = 'consumption'; continue; }
            if (line.includes('[ТЕХНИКИ]')) { currentPop = 'ТЕХНИКИ'; currentSection = 'consumption'; continue; }
            if (line.includes('[ИНЖЕНЕРЫ]')) { currentPop = 'ИНЖЕНЕРЫ'; currentSection = 'consumption'; continue; }

            // 1. Ресурсы
            if (currentSection === 'resources' && line.includes('-') && line.includes('(')) {
                const parts = line.split('-');
                const name = parts[0].trim();
                const priceMatch = parts[1].match(/\((\d+)\s+монет/);
                if (priceMatch) {
                    data.resources.push({ name, price: parseInt(priceMatch[1]) });
                }
            }

            // 2. Производства
            if (currentSection === 'productions' && line.includes(':') && line.includes('=')) {
                const [header, recipe] = line.split(':');
                const [inputs, outputs] = recipe.split('=');
                data.productions.push({
                    name: header.trim(),
                    inputs: this.parseIngredients(inputs),
                    outputs: this.parseIngredients(outputs)
                });
            }

            // 3. Потребление
            if (currentSection === 'consumption' && line.startsWith('Уровень')) {
                // Упрощенный пример записи: "Уровень 1: Зерно (0.01), Ткань (0.005)"
                data.populationsData[currentPop].push(line); 
            }
        }
        return data;
    }

    parseIngredients(str) {
        if (!str) return [];
        return str.split('+').map(part => {
            const match = part.trim().match(/(\d+)\s+(.+)/);
            if (match) {
                return { amount: parseInt(match[1]), resource: match[2].trim() };
            }
            return null;
        }).filter(i => i !== null);
    }
}
