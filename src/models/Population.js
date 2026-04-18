/**
 * Модель населения. Отвечает за потребности и уровни жизни.
 */
export class Population {
    constructor(type, count) {
        this.type = type; // 'Рабочие', 'Техники', 'Инженеры'
        this.count = count;
        this.needs = []; // Список потребностей из конфига
        this.happiness = 100;
        this.evolutionLevel = 1;
    }

    // Сокращенная логика потребления (будет расширена данными из Resourse.txt)
    consume(warehouse) {
        // Здесь мы будем вычитать ресурсы со склада острова
        // и менять счастье в зависимости от наличия еды/товаров
    }
}
