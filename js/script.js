const app = document.querySelector('.app');
const stage = document.querySelector('.stage');
const friend = document.querySelector('.friend');
const coffee = document.querySelector('.coffee');
const clouds = document.querySelector('.clouds');
const scoreValues = document.querySelectorAll('.score-value');
const bestValues = document.querySelectorAll('.best-value');
const newBestTag = document.querySelector('.new-best-tag');
const playButton = document.querySelector('.play-button');
const replayButton = document.querySelector('.replay-button');
const homeButton = document.querySelector('.home-button');
const shareButton = document.querySelector('.share-button');
const shareLabel = document.querySelector('.share-label');
const muteButton = document.querySelector('.mute-button');
const muteIcon = document.querySelector('.mute-icon');

const BEST_SCORE_KEY = 'pula-giu-giu:best-score';
const LOOP_INTERVAL_MS = 16;
const REPLAY_FOCUS_DELAY_MS = 600;
const SHARE_FEEDBACK_MS = 2000;

// Hitboxes as fractions of each sprite, so they scale with the screen.
// Friend: torso and arms span 18..72 of the 90-unit wide body.
const FRIEND_HITBOX = { left: 0.22, right: 0.78 };
// Cup: body spans x 12..64 of 80 and starts at y 36 of 100 (steam excluded).
const CUP_HITBOX = { left: 0.15, right: 0.8, heightRatio: 0.64 };

let score = 0;
let loopId = null;

const readBestScore = () => Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;

const renderValues = (elements, value) => {
    elements.forEach((element) => {
        element.textContent = value;
    });
};

const setState = (state) => {
    app.dataset.state = state;
};

const isPlaying = () => app.dataset.state === 'playing';

const jump = () => {
    if (friend.classList.contains('jump')) {
        return;
    }

    friend.classList.add('jump');
};

// The jump duration lives only in the CSS; drop the class when it ends.
const finishJump = (event) => {
    if (event.animationName !== 'jump') {
        return;
    }

    friend.classList.remove('jump');
};

const readFriendHeight = () => Number.parseFloat(window.getComputedStyle(friend).bottom);

// offsetLeft/offsetWidth ignore CSS transforms, so the spin does not inflate the box.
const isColliding = () => {
    const friendLeft = friend.offsetLeft + friend.offsetWidth * FRIEND_HITBOX.left;
    const friendRight = friend.offsetLeft + friend.offsetWidth * FRIEND_HITBOX.right;
    const cupLeft = coffee.offsetLeft + coffee.offsetWidth * CUP_HITBOX.left;
    const cupRight = coffee.offsetLeft + coffee.offsetWidth * CUP_HITBOX.right;
    const cupHeight = coffee.offsetHeight * CUP_HITBOX.heightRatio;

    const isOverlappingHorizontally = cupLeft < friendRight && cupRight > friendLeft;
    const isFriendTooLow = readFriendHeight() < cupHeight;

    return isOverlappingHorizontally && isFriendTooLow;
};

const freezeAt = (element) => {
    const leftPosition = element.offsetLeft;
    element.style.animation = 'none';
    element.style.left = `${leftPosition}px`;
};

const unfreeze = (element) => {
    element.style.animation = '';
    element.style.left = '';
};

const saveBestScore = () => {
    const isNewBest = score > readBestScore();

    if (isNewBest) {
        localStorage.setItem(BEST_SCORE_KEY, String(score));
    }

    newBestTag.hidden = !isNewBest;
    renderValues(bestValues, readBestScore());
};

const focusReplayLater = () => {
    // Delay so a held jump key does not instantly trigger "Jogar de novo".
    setTimeout(() => {
        replayButton.focus();
    }, REPLAY_FOCUS_DELAY_MS);
};

const endGame = () => {
    clearInterval(loopId);

    const friendHeight = readFriendHeight();
    freezeAt(coffee);
    freezeAt(clouds);

    friend.classList.remove('jump');
    friend.style.bottom = `${friendHeight}px`;
    friend.classList.add('is-defeated');
    coffee.classList.add('is-spilled');
    playRandomSound(['defeat-1', 'defeat-2']);

    saveBestScore();
    setState('over');
    focusReplayLater();
};

const checkCollision = () => {
    if (!isColliding()) {
        return;
    }

    endGame();
};

const resetRun = () => {
    score = 0;
    renderValues(scoreValues, score);

    friend.classList.remove('jump', 'is-defeated');
    friend.style.bottom = '';
    coffee.classList.remove('is-spilled');
    unfreeze(coffee);
    unfreeze(clouds);
};

const startGame = () => {
    unlockAudio();
    document.activeElement.blur();

    resetRun();
    setState('playing');

    clearInterval(loopId);
    loopId = setInterval(checkCollision, LOOP_INTERVAL_MS);
};

const goToMenu = () => {
    resetRun();
    setState('start');
    playButton.focus();
};

const countJumpedCoffee = () => {
    if (!isPlaying()) {
        return;
    }

    score += 1;
    renderValues(scoreValues, score);
    playSound('drop');
};

const handleKeyDown = (event) => {
    if (!isPlaying() || event.key === 'Tab') {
        return;
    }

    event.preventDefault();
    jump();
};

const handleStagePointerDown = (event) => {
    if (!isPlaying() || event.target.closest('button')) {
        return;
    }

    jump();
};

const showShareFeedback = (message) => {
    shareLabel.textContent = message;
    setTimeout(() => {
        shareLabel.textContent = 'Compartilhar';
    }, SHARE_FEEDBACK_MS);
};

const shareScore = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    const text = `Pulei ${score} cafés no Pula, Giu Giu! Consegue mais?`;

    if (navigator.share) {
        try {
            await navigator.share({ title: document.title, text, url });
        } catch {
            // The user closed the share sheet; nothing to do.
        }
        return;
    }

    try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        showShareFeedback('Link copiado!');
    } catch {
        showShareFeedback('Não deu para copiar');
    }
};

const renderMuteButton = () => {
    const muted = isMuted();
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.setAttribute('aria-label', muted ? 'Ativar som' : 'Silenciar som');
    muteIcon.textContent = muted ? 'volume_off' : 'volume_up';
};

const toggleMute = () => {
    unlockAudio();
    setMuted(!isMuted());
    renderMuteButton();
};

renderValues(bestValues, readBestScore());
renderMuteButton();

friend.addEventListener('animationend', finishJump);
coffee.addEventListener('animationiteration', countJumpedCoffee);
playButton.addEventListener('click', startGame);
replayButton.addEventListener('click', startGame);
homeButton.addEventListener('click', goToMenu);
shareButton.addEventListener('click', shareScore);
muteButton.addEventListener('click', toggleMute);
stage.addEventListener('pointerdown', handleStagePointerDown);
document.addEventListener('keydown', handleKeyDown);
