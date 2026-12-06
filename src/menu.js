import { HIGH_FIRE_LOGS, MAX_LOGS, PILE_CONFIGS } from './constants.js';
import { RECIPES } from './crafting.js';

const FIRE_SVG = `
<svg class="fire-svg" viewBox="0 0 7 8" shape-rendering="crispEdges">
  <path class="flame-top" d="M3 0h1v1H3zM2 1h2v1H2zM2 2h2v1H2zM5 2h1v1H5zM1 3h5v1H1z"/>
  <path class="flame-top-core" d="M2 3h3v1H2z"/>
  <path class="flame-bottom" d="M1 4h5v1H1zM0 5h7v1H0zM0 6h7v1H0zM1 7h5v1H1z"/>
  <path class="flame-bottom-core" d="M2 5h3v1H2zM2 6h3v1H2z"/>
</svg>`;

const FIRE_TITLES = [
    'No Fire (0 logs)',
    `Low Fire (1-${HIGH_FIRE_LOGS - 1} logs)`,
    `High Fire (${HIGH_FIRE_LOGS}-${MAX_LOGS} logs)`
];

export function createMenu() {
    const itemMap = Object.fromEntries(PILE_CONFIGS.map((p) => [p.type, p]));
    const collected = new Map();

    const recipeList = document.getElementById('recipe-list');
    const itemLegend = document.getElementById('item-legend');
    const fireLegend = document.getElementById('fire-legend');
    const potionGrid = document.getElementById('potion-grid');
    const potionCount = document.getElementById('potion-count');
    const hudFire = document.getElementById('hud-fire');

    function createIcon(color, title, extraClass = '') {
        const slot = document.createElement('span');
        slot.className = `pixel-slot ${extraClass}`.trim();
        if (title) slot.title = title;

        const swatch = document.createElement('span');
        swatch.className = 'color-icon';
        swatch.style.backgroundColor = color;
        slot.appendChild(swatch);
        return slot;
    }

    function createFireIcon(stage, extraClass = '') {
        const slot = document.createElement('span');
        slot.className = `pixel-slot fire-slot fire-stage-${stage} ${extraClass}`.trim();
        slot.title = FIRE_TITLES[stage];
        slot.innerHTML = FIRE_SVG;
        return slot;
    }

    function renderRecipes() {
        recipeList.innerHTML = '';
        RECIPES.forEach((recipe) => {
            const row = document.createElement('div');
            row.className = 'recipe-row';
            row.dataset.effect = recipe.effect;

            const name = document.createElement('div');
            name.className = 'recipe-name';
            name.textContent = recipe.name;

            const formula = document.createElement('div');
            formula.className = 'recipe-formula';

            recipe.ingredients.forEach((type, i) => {
                if (i > 0) {
                    const plus = document.createElement('span');
                    plus.className = 'formula-op';
                    plus.textContent = '+';
                    formula.appendChild(plus);
                }
                const item = itemMap[type];
                formula.appendChild(createIcon(item.color, item.name, 'item-slot'));
            });

            const fireSep = document.createElement('span');
            fireSep.className = 'formula-op formula-fire-sep';
            fireSep.textContent = '+';
            formula.appendChild(fireSep);

            formula.appendChild(createFireIcon(recipe.fire));

            const arrow = document.createElement('span');
            arrow.className = 'formula-op formula-eq';
            arrow.textContent = '=';
            formula.appendChild(arrow);

            const extra = recipe.effect === 'prismatic' ? 'result-slot prismatic-slot' : 'result-slot';
            formula.appendChild(createIcon(recipe.color, recipe.name, extra));

            row.appendChild(name);
            row.appendChild(formula);
            recipeList.appendChild(row);
        });
    }

    function renderLegend() {
        itemLegend.innerHTML = '';
        PILE_CONFIGS.filter((p) => p.type !== 'log').forEach((item) => {
            const entry = document.createElement('div');
            entry.className = 'legend-item';

            const swatch = document.createElement('span');
            swatch.className = 'legend-swatch';
            swatch.style.backgroundColor = item.color;

            const label = document.createElement('span');
            label.textContent = item.name;

            entry.appendChild(swatch);
            entry.appendChild(label);
            itemLegend.appendChild(entry);
        });

        fireLegend.innerHTML = '';
        [
            { stage: 1, label: `<${HIGH_FIRE_LOGS} Logs` },
            { stage: 2, label: `${HIGH_FIRE_LOGS}+ Logs` }
        ].forEach(({ stage, label }) => {
            const entry = document.createElement('div');
            entry.className = 'legend-item';
            entry.appendChild(createFireIcon(stage, 'legend-fire-slot'));

            const text = document.createElement('span');
            text.textContent = label;
            entry.appendChild(text);
            fireLegend.appendChild(entry);
        });
    }

    function setFireStage(stage) {
        if (!hudFire) return;
        hudFire.className = `hud-fire-icon fire-stage-${stage}`;
        hudFire.title = FIRE_TITLES[stage];
        hudFire.innerHTML = FIRE_SVG;
    }

    function renderPotions(highlightEffect = null) {
        potionGrid.innerHTML = '';
        const entries = Array.from(collected.values());
        potionCount.textContent = `${entries.length}/${RECIPES.length}`;

        for (let i = 0; i < RECIPES.length; i++) {
            const cell = document.createElement('div');
            const entry = entries[i];

            if (entry) {
                cell.className = 'potion-card collected';
                if (entry.recipe.effect === highlightEffect) cell.classList.add('just-crafted');

                const extra = entry.recipe.effect === 'prismatic' ? 'potion-slot prismatic-slot' : 'potion-slot';
                const slot = createIcon(entry.recipe.color, entry.recipe.name, extra);

                const badge = document.createElement('span');
                badge.className = 'stack-count';
                badge.textContent = `x${entry.count}`;
                slot.appendChild(badge);

                const label = document.createElement('div');
                label.className = 'potion-name';
                label.textContent = entry.recipe.name;

                cell.appendChild(slot);
                cell.appendChild(label);
            } else {
                cell.className = 'potion-card empty';
                const slot = document.createElement('span');
                slot.className = 'pixel-slot potion-slot empty-slot';
                slot.textContent = '?';

                const label = document.createElement('div');
                label.className = 'potion-name';
                label.textContent = '???';

                cell.appendChild(slot);
                cell.appendChild(label);
            }

            potionGrid.appendChild(cell);
        }
    }

    function recordPotion(result) {
        if (result.single || result.effect === 'unstable') return;

        const existing = collected.get(result.effect);
        if (existing) {
            existing.count += 1;
        } else {
            collected.set(result.effect, { recipe: result, count: 1 });
        }

        const row = recipeList.querySelector(`[data-effect="${result.effect}"]`);
        if (row) row.classList.add('crafted');
        renderPotions(result.effect);
    }

    function reset() {
        collected.clear();
        recipeList.querySelectorAll('.crafted').forEach((row) => row.classList.remove('crafted'));
        renderPotions();
    }

    document.querySelectorAll('.panel-toggle').forEach((btn) => {
        btn.addEventListener('click', (event) => {
            event.target.blur();
            const panel = btn.closest('.sidebar');
            const collapsed = panel.classList.toggle('collapsed');
            btn.textContent = collapsed ? '+' : '-';
        });
    });

    renderRecipes();
    renderLegend();
    renderPotions();

    return { recordPotion, setFireStage, reset };
}
