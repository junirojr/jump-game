const friend = document.querySelector('.friend');
const coffee = document.querySelector('.coffee');
const clouds = document.querySelector('.clouds');
const scoreValue = document.querySelector('.score-value');
const gameOverMessage = document.querySelector('.game-over-message');

const HIT_ZONE_LEFT_PX = 0;
const HIT_ZONE_RIGHT_PX = 95;
const SAFE_JUMP_HEIGHT_PX = 55;

let score = 0;
let isGameOver = false;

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

const handleInput = () => {
    unlockAudio();

    if (isGameOver) {
        window.location.reload();
        return;
    }

    jump();
};

const freezeAt = (element, leftPosition) => {
    element.style.animation = 'none';
    element.style.left = `${leftPosition}px`;
};

const endGame = (coffeePosition, cloudsPosition, friendHeight) => {
    isGameOver = true;

    freezeAt(coffee, coffeePosition);
    freezeAt(clouds, cloudsPosition);

    friend.classList.remove('jump');
    friend.style.bottom = `${friendHeight}px`;
    friend.classList.add('is-defeated');
    coffee.classList.add('is-spilled');
    playRandomSound(['defeat-1', 'defeat-2']);

    gameOverMessage.hidden = false;
};

const countJumpedCoffee = () => {
    if (isGameOver) {
        return;
    }

    score += 1;
    scoreValue.textContent = score;
    playSound('drop');
};

const loop = setInterval(() => {
    const coffeePosition = coffee.offsetLeft;
    const cloudsPosition = clouds.offsetLeft;
    const friendHeight = Number(window.getComputedStyle(friend).bottom.replace('px', ''));

    const isCoffeeInHitZone = coffeePosition > HIT_ZONE_LEFT_PX && coffeePosition <= HIT_ZONE_RIGHT_PX;
    const isFriendTooLow = friendHeight < SAFE_JUMP_HEIGHT_PX;

    if (isCoffeeInHitZone && isFriendTooLow) {
        endGame(coffeePosition, cloudsPosition, friendHeight);
        clearInterval(loop);
    }
}, 10);

friend.addEventListener('animationend', finishJump);
coffee.addEventListener('animationiteration', countJumpedCoffee);
document.addEventListener('keydown', handleInput);
document.addEventListener('pointerdown', handleInput);
