const field = document.getElementById('futsal-field');
const fieldSizeSelect = document.getElementById('field-size');
const gameModeSelect = document.getElementById('game-mode');
const setPieceOptions = document.getElementById('set-piece-options');
const setPieceTypeSelect = document.getElementById('set-piece-type');
const setPiecePositionSelect = document.getElementById('set-piece-position');
const addPlayerBtn = document.getElementById('add-player-btn');
const addOpponentBtn = document.getElementById('add-opponent-btn');
const resetBallBtn = document.getElementById('reset-ball-btn');
const ball = document.getElementById('ball');

let players = [];
let nextPlayerId = 1;
let ballPos = { x: 50, y: 50 };

// Kentän koon vaihto
fieldSizeSelect.addEventListener('change', () => {
    if (fieldSizeSelect.value === 'half') {
        field.classList.add('half-field');
    } else {
        field.classList.remove('half-field');
    }
    updateBallPosition();
    saveData();
});

// Pelitilanteen / erikoistilanteen valinta
gameModeSelect.addEventListener('change', () => {
    if (gameModeSelect.value === 'set-piece') {
        setPieceOptions.classList.remove('hidden');
        positionBallForSetPiece();
    } else {
        setPieceOptions.classList.add('hidden');
    }
    saveData();
});

setPieceTypeSelect.addEventListener('change', positionBallForSetPiece);
setPiecePositionSelect.addEventListener('change', positionBallForSetPiece);

function positionBallForSetPiece() {
    if (gameModeSelect.value !== 'set-piece') return;

    const type = setPieceTypeSelect.value;
    const pos = setPiecePositionSelect.value;

    if (type === 'corner') {
        if (pos.includes('left')) ballPos.x = 3;
        else ballPos.x = 97;

        if (pos.includes('opp')) ballPos.y = 3;
        else ballPos.y = 97;
    } else if (type === 'sideline') {
        if (pos.includes('left')) ballPos.x = 3;
        else ballPos.x = 97;

        if (pos.includes('opp')) ballPos.y = 25;
        else ballPos.y = 75;
    }

    updateBallPosition();
    saveData();
}

function updateBallPosition() {
    ball.style.left = `${ballPos.x}%`;
    ball.style.top = `${ballPos.y}%`;
}

resetBallBtn.addEventListener('click', () => {
    ballPos = { x: 50, y: 50 };
    updateBallPosition();
    saveData();
});

// Pallon raahauslogiikka
let isBallDragging = false;
ball.addEventListener('pointerdown', (e) => {
    isBallDragging = true;
    ball.setPointerCapture(e.pointerId);
});

ball.addEventListener('pointermove', (e) => {
    if (!isBallDragging) return;
    const rect = field.getBoundingClientRect();
    let x = ((e.clientX - rect.left) / rect.width) * 100;
    let y = ((e.clientY - rect.top) / rect.height) * 100;

    ballPos.x = Math.max(2, Math.min(98, x));
    ballPos.y = Math.max(2, Math.min(98, y));
    updateBallPosition();
});

ball.addEventListener('pointerup', () => {
    isBallDragging = false;
    saveData();
});

// Pelaajien lisäys (omat tai vastustajat)
function addPlayer(isOpponent = false, x = 50, y = 50) {
    const player = {
        id: nextPlayerId++,
        x: x,
        y: y,
        number: String(players.filter(p => p.isOpponent === isOpponent).length + 1),
        isOpponent: isOpponent
    };
    players.push(player);
    renderPlayers();
    saveData();
}

addPlayerBtn.addEventListener('click', () => addPlayer(false, Math.random() * 80 + 10, Math.random() * 80 + 10));
addOpponentBtn.addEventListener('click', () => addPlayer(true, Math.random() * 80 + 10, Math.random() * 80 + 10));

function renderPlayers() {
    document.querySelectorAll('.player-token').forEach(el => el.remove());

    players.forEach(player => {
        const token = document.createElement('div');
        token.className = `player-token ${player.isOpponent ? 'opponent' : ''}`;
        token.textContent = player.number;
        token.style.left = `${player.x}%`;
        token.style.top = `${player.y}%`;

        // Klikkaamalla numeroa voi vaihtaa sen
        token.addEventListener('click', (e) => {
            e.stopPropagation();
            const newNum = prompt('Anna uusi numero / kirjain pelaajalle:', player.number);
            if (newNum !== null && newNum.trim() !== '') {
                player.number = newNum.trim();
                renderPlayers();
                saveData();
            }
        });

        const removeBtn = document.createElement('span');
        removeBtn.className = 'remove-token';
        removeBtn.textContent = '✕';
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            players = players.filter(p => p.id !== player.id);
            renderPlayers();
            saveData();
        });
        token.appendChild(removeBtn);

        let isDragging = false;

        token.addEventListener('pointerdown', (e) => {
            isDragging = true;
            token.setPointerCapture(e.pointerId);
        });

        token.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const rect = field.getBoundingClientRect();
            let x = ((e.clientX - rect.left) / rect.width) * 100;
            let y = ((e.clientY - rect.top) / rect.height) * 100;

            player.x = Math.max(2, Math.min(98, x));
            player.y = Math.max(2, Math.min(98, y));
            token.style.left = `${player.x}%`;
            token.style.top = `${player.y}%`;
        });

        token.addEventListener('pointerup', () => {
            isDragging = false;
            saveData();
        });

        field.appendChild(token);
    });
}

// Tallennus ja lataus
function loadData() {
    const saved = localStorage.getItem('futsal_app_state_v2');
    if (saved) {
        const data = JSON.parse(saved);
        fieldSizeSelect.value = data.fieldSize || 'full';
        if (fieldSizeSelect.value === 'half') field.classList.add('half-field');

        gameModeSelect.value = data.gameMode || 'play';
        if (gameModeSelect.value === 'set-piece') setPieceOptions.classList.remove('hidden');

        setPieceTypeSelect.value = data.setPieceType || 'corner';
        setPiecePositionSelect.value = data.setPiecePosition || 'opp-left';

        ballPos = data.ballPos || { x: 50, y: 50 };
        players = data.players || [];
        if (players.length > 0) {
            nextPlayerId = Math.max(...players.map(p => p.id)) + 1;
        }
    } else {
        // Oletuspelaajat (omat siniset ja vastustajat punaiset)
        addPlayer(false, 30, 50);
        addPlayer(false, 50, 70);
        addPlayer(true, 50, 30);
        addPlayer(true, 70, 50);
    }
    updateBallPosition();
    renderPlayers();
}

function saveData() {
    const data = {
        fieldSize: fieldSizeSelect.value,
        gameMode: gameModeSelect.value,
        setPieceType: setPieceTypeSelect.value,
        setPiecePosition: setPiecePositionSelect.value,
        ballPos: ballPos,
        players: players
    };
    localStorage.setItem('futsal_app_state_v2', JSON.stringify(data));
}

// Käynnistys
loadData();