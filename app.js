
const API_URL = 'https://dummyjson.com/users';
const LIMIT = 6;

// Элементы HTML
const list = document.getElementById('list');
const searchInput = document.getElementById('search');
const loadMoreBtn = document.getElementById('loadMore');
const message = document.getElementById('message');

// Состояние приложения
let skip = 0;
let total = 0;
let timerId = null;
let isSearching = false;
let requestId = 0;

// =====================================
// 1. СОЗДАНИЕ КАРТОЧКИ ПОЛЬЗОВАТЕЛЯ
// =====================================

function createUserCard(user) {
    const card = document.createElement('div');

    card.className = 'user-card';
    card.dataset.id = user.id;

    const image = document.createElement('img');
    image.src = user.image;
    image.alt = `${user.firstName} ${user.lastName}`;

    const info = document.createElement('div');
    info.className = 'user-info';

    const name = document.createElement('p');
    name.textContent = `${user.firstName} ${user.lastName}`;

    const email = document.createElement('p');
    email.textContent = user.email;

    const city = document.createElement('p');
    city.textContent = `Город: ${user.address.city}`;

    info.append(name, email, city);
    card.append(image, info);

    return card;
}

// =====================================
// 2. ОТОБРАЖЕНИЕ ПОЛЬЗОВАТЕЛЕЙ
// =====================================

function renderUsers(users) {
    users.forEach(user => {
        list.append(createUserCard(user));
    });
}

// =====================================
// 3. ЗАГРУЗКА ПОЛЬЗОВАТЕЛЕЙ
// =====================================

async function loadUsers(reset = false) {
    if (reset) {
        skip = 0;
        total = 0;
        list.innerHTML = '';
    }

    const currentRequest = ++requestId;

    loadMoreBtn.disabled = true;
    loadMoreBtn.textContent = 'Загрузка...';
    message.textContent = 'Загрузка пользователей...';

    try {
        const response = await fetch(
            `${API_URL}?limit=${LIMIT}&skip=${skip}`
        );

        if (!response.ok) {
            throw new Error('Ошибка загрузки пользователей');
        }

        const data = await response.json();

        if (currentRequest !== requestId) return;

        renderUsers(data.users);

        total = data.total;
        skip += data.users.length;

        message.textContent = '';

        if (skip >= total) {
            loadMoreBtn.hidden = true;
        } else {
            loadMoreBtn.hidden = false;
        }

    } catch (error) {
        if (currentRequest !== requestId) return;

        message.textContent = error.message;

    } finally {
        if (currentRequest === requestId) {
            loadMoreBtn.disabled = false;
            loadMoreBtn.textContent = 'Загрузить ещё';
        }
    }
}

// =====================================
// 4. КНОПКА ЗАГРУЗИТЬ ЕЩЁ
// =====================================

loadMoreBtn.addEventListener('click', () => {
    if (!isSearching) {
        loadUsers();
    }
});

// =====================================
// 5. ПОИСК ПОЛЬЗОВАТЕЛЕЙ
// =====================================

async function searchUsers(query) {
    const currentRequest = ++requestId;

    list.innerHTML = '';
    skip = 0;
    total = 0;

    loadMoreBtn.hidden = true;
    message.textContent = 'Поиск...';

    try {
        const response = await fetch(
            `${API_URL}/search?q=${encodeURIComponent(query)}`
        );

        if (!response.ok) {
            throw new Error('Ошибка поиска пользователей');
        }

        const data = await response.json();

        if (currentRequest !== requestId) return;

        total = data.total;

        if (data.users.length === 0) {
            message.textContent = 'Пользователи не найдены';
            return;
        }

        renderUsers(data.users);

        message.textContent =
            `Найдено пользователей: ${data.total}`;

    } catch (error) {
        if (currentRequest !== requestId) return;

        message.textContent = error.message;
    }
}

// =====================================
// 6. DEBOUNCE 400 МС
// =====================================

searchInput.addEventListener('input', () => {
    clearTimeout(timerId);

    timerId = setTimeout(() => {
        const query = searchInput.value.trim();

        if (query === '') {
            isSearching = false;
            loadMoreBtn.hidden = false;
            loadUsers(true);
        } else {
            isSearching = true;
            searchUsers(query);
        }

    }, 400);
});

// =====================================
// 7. СОЗДАНИЕ МОДАЛЬНОГО ОКНА
// =====================================

function openModal() {
    const overlay = document.createElement('div');

    Object.assign(overlay.style, {
        position: 'fixed',
        inset: '0',
        background: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: '1000',
        padding: '15px',
        boxSizing: 'border-box'
    });

    const box = document.createElement('div');

    Object.assign(box.style, {
        background: '#ffffff',
        padding: '25px',
        borderRadius: '12px',
        maxWidth: '440px',
        width: '100%',
        maxHeight: '85vh',
        overflowY: 'auto',
        position: 'relative',
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
        boxSizing: 'border-box'
    });

    const closeBtn = document.createElement('button');

    closeBtn.textContent = '×';

    Object.assign(closeBtn.style, {
        position: 'absolute',
        top: '10px',
        right: '15px',
        border: 'none',
        background: 'none',
        fontSize: '28px',
        cursor: 'pointer',
        color: '#555'
    });

    const content = document.createElement('div');

    content.textContent = 'Загрузка...';

    Object.assign(content.style, {
        textAlign: 'center',
        color: '#333'
    });

    // Закрытие модального окна
    function close() {
        overlay.remove();

        document.removeEventListener(
            'keydown',
            handleKeydown
        );
    }

    // Закрытие по Escape
    function handleKeydown(event) {
        if (event.key === 'Escape') {
            close();
        }
    }

    // Закрытие по кнопке
    closeBtn.addEventListener('click', close);

    // Закрытие по тёмному фону
    overlay.addEventListener('click', event => {
        if (event.target === overlay) {
            close();
        }
    });

    // Добавляем обработчик Escape
    document.addEventListener('keydown', handleKeydown);

    box.append(closeBtn, content);
    overlay.append(box);

    document.body.append(overlay);

    return {
        content,
        close
    };
}

// =====================================
// 8. ПОДРОБНАЯ ИНФОРМАЦИЯ О ПОЛЬЗОВАТЕЛЕ
// =====================================

async function showUserDetails(id) {
    const modal = openModal();

    try {
        const response = await fetch(`${API_URL}/${id}`);

        if (!response.ok) {
            throw new Error(
                'Не удалось загрузить информацию пользователя'
            );
        }

        const user = await response.json();

        // Главная карточка
        const profileCard = document.createElement('div');

        Object.assign(profileCard.style, {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            gap: '10px',
            paddingTop: '15px',
            boxSizing: 'border-box'
        });

        // Аватар пользователя
        const avatar = document.createElement('img');

        avatar.src = user.image;
        avatar.alt = `${user.firstName} ${user.lastName}`;

        Object.assign(avatar.style, {
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            objectFit: 'cover',
            border: '3px solid #2563eb'
        });

        // Имя и фамилия
        const title = document.createElement('h2');

        title.textContent =
            `${user.firstName} ${user.lastName}`;

        Object.assign(title.style, {
            margin: '5px 0',
            fontSize: '23px',
            color: '#222'
        });

        // Подзаголовок
        const subtitle = document.createElement('p');

        subtitle.textContent = user.company.title;

        Object.assign(subtitle.style, {
            margin: '0 0 15px',
            color: '#2563eb',
            fontSize: '14px'
        });

        // Контейнер информации
        const details = document.createElement('div');

        Object.assign(details.style, {
            width: '100%',
            textAlign: 'left'
        });

        // Данные пользователя
        const userDetails = [
            ['Email', user.email],
            ['Телефон', user.phone],
            ['Возраст', user.age],
            ['Компания', user.company.name],
            ['Должность', user.company.title],
            ['Адрес', user.address.address],
            ['Город', user.address.city],
            ['Страна', user.address.country]
        ];

        // Создание строк информации
        userDetails.forEach(([label, value]) => {
            const row = document.createElement('div');

            Object.assign(row.style, {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '11px 5px',
                borderBottom: '1px solid #eeeeee',
                fontSize: '14px'
            });

            const labelElement = document.createElement('strong');

            labelElement.textContent = label + ':';

            Object.assign(labelElement.style, {
                color: '#555',
                minWidth: '85px'
            });

            const valueElement = document.createElement('span');

            valueElement.textContent = value || 'Не указано';

            Object.assign(valueElement.style, {
                color: '#222',
                textAlign: 'right',
                overflowWrap: 'anywhere'
            });

            row.append(labelElement, valueElement);

            details.append(row);
        });

        // Собираем карточку
        profileCard.append(
            avatar,
            title,
            subtitle,
            details
        );

        // Показываем карточку
        modal.content.innerHTML = '';
        modal.content.append(profileCard);

    } catch (error) {
        modal.content.textContent = error.message;
    }
}

// =====================================
// 9. ДЕЛЕГИРОВАНИЕ СОБЫТИЙ
// =====================================

list.addEventListener('click', event => {
    const card = event.target.closest('[data-id]');

    if (!card || !list.contains(card)) {
        return;
    }

    const userId = card.dataset.id;

    showUserDetails(userId);
});

// =====================================
// 10. ПЕРВОНАЧАЛЬНАЯ ЗАГРУЗКА
// =====================================

loadUsers(true);
