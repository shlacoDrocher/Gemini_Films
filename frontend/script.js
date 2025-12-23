let currentUser = JSON.parse(localStorage.getItem('gemini_user') || 'null');
        let activeChatId = null;
        let activeSessionId = Date.now();
        let isIncognito = false;
        let chatToDeleteId = null;
        let chatToDeleteElement = null;
        
        // Переменные для отслеживания состояния "Думает..."
        let pendingChatId = null; 
        let pendingUserMessage = null; 

        marked.setOptions({ breaks: true, gfm: true });

        // Elements
        const chatContainer = document.getElementById('chatContainer');
        const welcomeMessage = document.getElementById('welcomeMessage');
        const chatHistoryList = document.getElementById('chatHistoryList');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('overlay');
        const authModal = document.getElementById('authModal');
        const profileMenu = document.getElementById('profileMenu');
        const incognitoWrapper = document.getElementById('incognitoWrapper');
        const incognitoBtn = document.getElementById('incognitoBtn');
        const chatForm = document.getElementById('chatForm');
        const deleteModal = document.getElementById('deleteModal');
        const logoutModal = document.getElementById('logoutModal');
        const logoutModalContent = document.getElementById('logoutModalContent');

        // === 0. CANVAS ANIMATION (STARS & COMETS) ===
        const canvas = document.getElementById('starfield');
        const ctx = canvas.getContext('2d');
        let stars = [];
        let comets = [];
        let width, height;

        function initCanvas() {
            resizeCanvas();
            window.addEventListener('resize', resizeCanvas);
            animate();
        }

        function resizeCanvas() {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
            createStars();
        }

        function createStars() {
            stars = [];
            const starCount = Math.floor((width * height) / 4000); 
            for (let i = 0; i < starCount; i++) {
                stars.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    radius: Math.random() * 1.2 + 0.3,
                    pulse: Math.random() * Math.PI * 2, 
                    pulseSpeed: Math.random() * 0.05 + 0.02, 
                    resetting: false 
                });
            }
        }

        function createComet() {
            const startX = Math.random() * width;
            const angle = Math.PI / 2 + (Math.random() * 0.4 - 0.2); 
            
            comets.push({
                x: startX,
                y: -150, 
                length: Math.random() * 200 + 150, 
                speed: Math.random() * 8 + 10, 
                angle: angle,
                opacity: 0
            });
        }

        function animate() {
            ctx.clearRect(0, 0, width, height);

            // --- STARS ---
            for (let star of stars) {
                star.pulse += star.pulseSpeed;
                
                let sinValue = Math.sin(star.pulse);
                let alpha = (sinValue + 1) / 2;

                if (alpha < 0.05) {
                    if (!star.resetting) {
                        star.x = Math.random() * width;
                        star.y = Math.random() * height;
                        star.radius = Math.random() * 1.2 + 0.3;
                        star.pulseSpeed = Math.random() * 0.05 + 0.02; 
                        star.resetting = true; 
                    }
                } else {
                    star.resetting = false;
                }

                alpha = Math.max(0, Math.min(1, alpha));

                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
                ctx.fill();
            }

            // --- COMETS ---
            if (Math.random() < 0.003) createComet(); 
            
            for (let i = comets.length - 1; i >= 0; i--) {
                let c = comets[i];
                
                c.x += Math.cos(c.angle) * c.speed;
                c.y += Math.sin(c.angle) * c.speed;
                
                if (c.y < height * 0.3) {
                    c.opacity = Math.min(1, c.opacity + 0.02);
                } 
                else if (c.y > height * 0.7) {
                    c.opacity = Math.max(0, c.opacity - 0.03);
                }
                
                if (c.opacity <= 0 && c.y > height * 0.7 || c.y > height + 200) {
                    comets.splice(i, 1);
                    continue;
                }

                const endX = c.x - Math.cos(c.angle) * c.length;
                const endY = c.y - Math.sin(c.angle) * c.length;

                const gradient = ctx.createLinearGradient(c.x, c.y, endX, endY);
                gradient.addColorStop(0, `rgba(255, 255, 255, ${c.opacity})`);
                gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

                ctx.strokeStyle = gradient;
                ctx.lineWidth = 1.8;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(c.x, c.y);
                ctx.lineTo(endX, endY);
                ctx.stroke();
            }
            requestAnimationFrame(animate);
        }

        // === 1. FORMATTING ===
        function formatAndLinkText(text) {
            if (!text) return text;
            
            // 0. ПРЕДВАРИТЕЛЬНАЯ ОБРАБОТКА: Гарантируем черту перед 1-м пунктом
            // Если перед "1." нет тире (---) и это не начало текста, добавляем разделитель.
            // Ищем: любой символ кроме тире, переносы, возможные заголовки ###, звезды **, потом 1. и стикер
            text = text.replace(/([^-\n])\n+\s*(?:#{1,6}\s*)?(?:[\*\_]*\s*)?1\.\s*(?:[\*\_]*\s*)?(?=🎬)/g, '$1\n\n---\n\n1. ');

            // 1. Форматирование переносов для данных фильма
            let formatted = text
                .replace(/([^\n])\s*(📅)/g, '$1\n$2')
                .replace(/([^\n])\s*(🎭)/g, '$1\n$2')
                .replace(/([^\n])\s*(⭐️)/g, '$1\n$2')
                .replace(/([^\n])\s*(🎞️)/g, '$1\n$2')
                .replace(/([^\n])\s*(📖)/g, '$1\n$2');

            // 2. Создание кнопок-ссылок (ИСПРАВЛЕННЫЙ REGEX ДЛЯ ### И **)
            // Этот regex умеет "проглатывать" markdown-заголовки и жирность перед названием
            formatted = formatted.replace(
                /(^|\n)\s*(?:#{1,6}\s*)?(?:[\*\_]*\s*)?((?:\d+\.|[\-\•])\s*)?(?:[\*\_]*\s*)?(🎬)\s*([^\n]+)/g, 
                (match, lineStart, numberPrefix, icon, title) => {
                    
                    // Очищаем название от Markdown (*, _, [, ]) для ссылки в Google
                    const cleanTitleForUrl = title.replace(/[\*\_\`\[\]]/g, '').trim();
                    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(cleanTitleForUrl + " смотреть")}`;
                    
                    // Если есть номер (например "1. "), делаем его жирным и серым, но без заголовка ###
                    const prefixDisplay = numberPrefix ? `<span class="font-bold text-zinc-400 mr-2">${numberPrefix}</span>` : '';
                    
                    // Возвращаем: Перенос строки + Номер + Кнопка
                    return `${lineStart}${prefixDisplay}<a href="${searchUrl}" target="_blank" class="movie-link-chip"><i class="ph-fill ph-play-circle"></i> ${title.trim()}</a>`;
                }
            );
            return formatted;
        }

        function applyMessageStyles(element) {
            element.querySelectorAll('h3').forEach(h => h.classList.add('text-lg', 'font-bold', 'text-white', 'mt-4', 'mb-2'));
            element.querySelectorAll('strong').forEach(s => s.classList.add('text-white', 'font-semibold'));
            element.querySelectorAll('ul').forEach(u => u.classList.add('list-disc', 'pl-5', 'space-y-1', 'text-zinc-300'));
        }

        // === 2. INIT ===
        document.addEventListener('DOMContentLoaded', () => {
            initCanvas(); 
            updateProfileUI();
            if (currentUser) loadHistory();
            
            document.addEventListener('click', (e) => {
                const profileSection = document.getElementById('profileSection');
                if (!profileSection.contains(e.target) && !profileMenu.contains(e.target)) {
                    profileMenu.classList.remove('active');
                }
                if(!e.target.closest('.history-menu-btn') && !e.target.closest('.dropdown-menu')) {
                    document.querySelectorAll('.dropdown-menu').forEach(el => el.classList.remove('active'));
                }
            });
        });

        // === 3. UI FUNCTIONS ===
        function toggleSidebar() { 
            const isOpen = sidebar.classList.contains('open'); 
            if(isOpen){
                sidebar.classList.remove('open'); sidebar.classList.add('closed');
                overlay.classList.add('hidden'); localStorage.setItem('gemini_sidebar_state', 'closed');
            } else {
                sidebar.classList.remove('closed'); sidebar.classList.add('open');
                if(window.innerWidth < 768) overlay.classList.remove('hidden');
                localStorage.setItem('gemini_sidebar_state', 'open');
            } 
        }

        function closeSidebarIfMobile() {
            if(window.innerWidth < 768 && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open'); sidebar.classList.add('closed'); overlay.classList.add('hidden');
            }
        }

        function toggleIncognito() {
            if (!currentUser) return;
            isIncognito = !isIncognito;
            if(isIncognito) {
                incognitoBtn.classList.replace('text-zinc-500', 'text-purple-400');
                incognitoBtn.classList.add('bg-purple-500/10');
                chatForm.classList.add('incognito-glow');
                document.getElementById('defaultDisclaimer').classList.add('hidden');
                document.getElementById('incognitoDisclaimer').classList.remove('hidden');
            } else {
                incognitoBtn.classList.replace('text-purple-400', 'text-zinc-500');
                incognitoBtn.classList.remove('bg-purple-500/10');
                chatForm.classList.remove('incognito-glow');
                document.getElementById('defaultDisclaimer').classList.remove('hidden');
                document.getElementById('incognitoDisclaimer').classList.add('hidden');
            }
            startNewChat();
        }

        function togglePassword(inputId, btn) {
            const input = document.getElementById(inputId);
            const icon = btn.querySelector('i');
            if (input.type === "password") {
                input.type = "text";
                icon.classList.replace('ph-eye-slash', 'ph-eye');
                btn.classList.replace('text-zinc-500', 'text-blue-400');
            } else {
                input.type = "password";
                icon.classList.replace('ph-eye', 'ph-eye-slash');
                btn.classList.replace('text-blue-400', 'text-zinc-500');
            }
        }

        function updateProfileUI() {
            const nameEl = document.getElementById('userNameDisplay');
            const avatarEl = document.getElementById('avatarEl');
            if (currentUser) {
                nameEl.textContent = currentUser.name;
                avatarEl.textContent = currentUser.name[0].toUpperCase();
                avatarEl.classList.replace('bg-zinc-800', 'bg-white');
                avatarEl.classList.replace('text-white', 'text-black');
                incognitoWrapper.classList.remove('hidden');
            } else {
                nameEl.textContent = "Войти";
                avatarEl.textContent = "?";
                avatarEl.classList.replace('bg-white', 'bg-zinc-800');
                avatarEl.classList.replace('text-black', 'text-white');
                incognitoWrapper.classList.add('hidden');
                isIncognito = false;
                chatHistoryList.innerHTML = '<div class="text-center mt-8 text-zinc-600 text-xs px-2">Войдите, чтобы сохранять историю</div>';
            }
        }

        function toggleProfileMenu() {
            if (!currentUser) { openModal(); return; }
            profileMenu.classList.toggle('active');
        }

        function openLogoutModal() {
            profileMenu.classList.remove('active');
            logoutModal.classList.remove('hidden');
            logoutModal.classList.add('flex');
            requestAnimationFrame(() => {
                logoutModal.classList.remove('opacity-0');
                logoutModalContent.classList.remove('scale-95');
                logoutModalContent.classList.add('scale-100');
            });
        }

        function closeLogoutModal() {
            logoutModal.classList.add('opacity-0');
            logoutModalContent.classList.remove('scale-100');
            logoutModalContent.classList.add('scale-95');
            setTimeout(() => {
                logoutModal.classList.add('hidden');
                logoutModal.classList.remove('flex');
            }, 200);
        }

        function confirmLogout() {
            localStorage.removeItem('gemini_user');
            currentUser = null;
            closeLogoutModal();
            startNewChat();
            updateProfileUI();
        }

        // === AUTH & API ===
        function openModal() { authModal.classList.remove('hidden'); authModal.classList.add('flex'); showLogin(); }
        function closeModal() { authModal.classList.add('hidden'); authModal.classList.remove('flex'); }
        function showLogin() {
            document.getElementById('loginFormSection').classList.remove('hidden');
            document.getElementById('registerFormSection').classList.add('hidden');
        }
        function showRegister() {
            document.getElementById('loginFormSection').classList.add('hidden');
            document.getElementById('registerFormSection').classList.remove('hidden');
        }

        async function handleLogin(e) {
            e.preventDefault();
            try {
                const res = await fetch('/api/login', {
                    method: 'POST', headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        email: document.getElementById('loginEmail').value,
                        password: document.getElementById('loginPass').value
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail);
                currentUser = { id: data.user_id, name: data.user_name };
                localStorage.setItem('gemini_user', JSON.stringify(currentUser));
                closeModal(); updateProfileUI(); await loadHistory();
            } catch (err) {
                document.getElementById('loginError').textContent = err.message;
                document.getElementById('loginError').classList.remove('hidden');
            }
        }

        async function handleRegister(e) {
            e.preventDefault();
            try {
                const res = await fetch('/api/register', {
                    method: 'POST', headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        user_name: document.getElementById('regName').value,
                        email: document.getElementById('regEmail').value,
                        password: document.getElementById('regPass').value
                    })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail);
                currentUser = { id: data.user_id, name: document.getElementById('regName').value };
                localStorage.setItem('gemini_user', JSON.stringify(currentUser));
                closeModal(); updateProfileUI(); startNewChat();
            } catch (err) {
                document.getElementById('regError').textContent = err.message;
                document.getElementById('regError').classList.remove('hidden');
            }
        }

        // === HISTORY LOGIC ===
        async function loadHistory() {
            if (!currentUser) return;
            try {
                const res = await fetch(`/api/chats/${currentUser.id}`);
                if (res.status === 404) { confirmLogout(); return; }
                const data = await res.json();
                chatHistoryList.innerHTML = '';
                if(data.chats.length === 0) {
                    chatHistoryList.innerHTML = '<div class="text-center mt-4 text-zinc-600 text-xs">Пусто</div>';
                } else {
                    data.chats.forEach(chat => renderHistoryItem(chat));
                }
            } catch (e) { console.error(e); }
        }

        function renderHistoryItem(chat) {
            const div = document.createElement('div');
            div.id = `chat-item-${chat.id}`;
            div.className = "history-item group relative w-full rounded-lg transition-all hover:bg-zinc-800/50 flex items-center pr-1 mb-1";
            if (activeChatId === chat.id) div.classList.add('bg-zinc-800');

            div.innerHTML = `
                <button onclick="loadChat('${chat.id}')" class="flex-1 px-3 py-2 text-sm text-zinc-400 group-hover:text-zinc-200 truncate text-left">${chat.title}</button>
                <div class="relative hidden group-hover:block">
                    <button class="history-menu-btn p-1 text-zinc-500 hover:text-white rounded" onclick="openHistoryMenu(event, this)"><i class="ph-bold ph-dots-three"></i></button>
                    <div class="dropdown-menu absolute right-0 top-6 bg-[#18181b] border border-zinc-700 rounded-lg shadow-xl z-50 p-1 hidden w-32">
                        <button onclick="confirmDeleteChat('${chat.id}', event)" class="text-red-400 hover:bg-zinc-800 px-2 py-2 text-xs w-full text-left rounded flex items-center gap-2"><i class="ph ph-trash"></i> Удалить</button>
                    </div>
                </div>
            `;
            div.onmouseleave = function() {
                const menu = this.querySelector('.dropdown-menu');
                menu.classList.remove('active');
                setTimeout(() => { if (!menu.classList.contains('active')) menu.classList.add('hidden'); }, 100);
            };
            chatHistoryList.prepend(div);
        }

        function openHistoryMenu(e, btn) {
            e.stopPropagation();
            const menu = btn.nextElementSibling;
            document.querySelectorAll('.dropdown-menu').forEach(el => { if(el!==menu) el.classList.remove('active'); });
            menu.classList.remove('hidden');
            setTimeout(() => menu.classList.add('active'), 10);
        }

        function confirmDeleteChat(chatId, e) {
            e.stopPropagation();
            chatToDeleteId = chatId;
            chatToDeleteElement = document.getElementById(`chat-item-${chatId}`);
            deleteModal.classList.remove('hidden'); deleteModal.classList.add('flex');
            requestAnimationFrame(() => {
                deleteModal.classList.remove('opacity-0');
                document.getElementById('deleteModalContent').classList.replace('scale-95', 'scale-100');
            });
        }
        
        function closeDeleteModal() {
            deleteModal.classList.add('opacity-0');
            document.getElementById('deleteModalContent').classList.replace('scale-100', 'scale-95');
            setTimeout(() => { deleteModal.classList.add('hidden'); deleteModal.classList.remove('flex'); }, 200);
        }

        async function handleDeleteConfirm() {
            if (!chatToDeleteId || !currentUser) return;
            try {
                await fetch(`/api/chat/${chatToDeleteId}?user_id=${currentUser.id}`, { method: 'DELETE' });
                if (chatToDeleteElement) chatToDeleteElement.remove();
                if (activeChatId === chatToDeleteId) startNewChat();
                if (chatHistoryList.children.length === 0) chatHistoryList.innerHTML = '<div class="text-center mt-4 text-zinc-600 text-xs">Пусто</div>';
                closeDeleteModal();
            } catch (e) { alert("Ошибка удаления"); }
        }

        // === CHAT LOADING & RENDERING ===
        
        async function loadChat(chatId) {
            if (!currentUser) return;
            activeChatId = chatId;
            activeSessionId = Date.now(); 

            // === FIX: РАЗБЛОКИРОВКА КНОПКИ ПРИ СМЕНЕ ЧАТА ===
            document.getElementById('submitBtn').disabled = false;

            document.querySelectorAll('.history-item').forEach(el => el.classList.remove('bg-zinc-800'));
            const activeItem = document.getElementById(`chat-item-${chatId}`);
            if (activeItem) activeItem.classList.add('bg-zinc-800');

            chatContainer.innerHTML = '';
            welcomeMessage.style.display = 'none';
            // Не показываем лоадер сразу, чтобы не моргало, проверим данные
            closeSidebarIfMobile();

            try {
                const res = await fetch(`/api/chat/${chatId}?user_id=${currentUser.id}`);
                const data = await res.json();

                if (data.messages && data.messages.length > 0) {
                    for (const msg of data.messages) {
                        const role = (msg.role === 'user') ? 'user' : 'ai';
                        const msgBlock = createMessageBlock(role);
                        
                        if (role === 'user') {
                            msgBlock.textContent = msg.content;
                        } else {
                            try {
                                const jsonContent = JSON.parse(msg.content);
                                const textContent = jsonContent.text || msg.content;
                                const formatted = formatAndLinkText(textContent);
                                msgBlock.innerHTML = marked.parse(formatted);
                                applyMessageStyles(msgBlock);
                            } catch (e) {
                                msgBlock.innerHTML = marked.parse(msg.content);
                                applyMessageStyles(msgBlock);
                            }
                        }
                    }
                    setTimeout(() => chatContainer.scrollTop = chatContainer.scrollHeight, 100);
                } else {
                    // Если сообщений нет в базе (но мы, возможно, ждем генерацию)
                    // Оставляем пустым или ставим заглушку
                }

                // === FIX: ВОССТАНОВЛЕНИЕ СОСТОЯНИЯ "ДУМАЕТ" И СООБЩЕНИЯ ПОЛЬЗОВАТЕЛЯ ===
                // Если мы вернулись в чат, в котором идет генерация (pendingChatId совпадает)
                if (pendingChatId === chatId) {
                    // 1. Проверяем, есть ли последнее сообщение пользователя в том, что пришло с сервера.
                    // Если сервер еще не сохранил сообщение пользователя в БД (асинхронность), 
                    // нам нужно отрисовать его вручную из pendingUserMessage.
                    
                    const lastApiMsg = data.messages && data.messages.length > 0 ? data.messages[data.messages.length - 1] : null;
                    
                    // Если сообщения нет в API ИЛИ оно не совпадает с тем, что мы отправили
                    if (pendingUserMessage) {
                        if (!lastApiMsg || lastApiMsg.role !== 'user' || lastApiMsg.content !== pendingUserMessage) {
                            createMessageBlock('user').textContent = pendingUserMessage;
                        }
                    }
                    
                    // 2. Восстанавливаем индикатор загрузки "Думает..."
                    // Убедимся, что его еще нет
                    if (!chatContainer.querySelector('.typing-dot')) {
                        createLoadingBlock();
                    }
                }

            } catch (err) {
                showError("Не удалось загрузить историю.");
            }
        }

        document.getElementById('chatForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('submitBtn');
            const input = document.getElementById('userInput');
            const text = input.value.trim();
            if(!text || btn.disabled) return;

            const sessionId = activeSessionId;
            const wasNewChat = activeChatId === null; 

            welcomeMessage.style.display = 'none';
            createMessageBlock('user').textContent = text;
            input.value = ''; input.style.height = 'auto'; btn.disabled = true;
            
            // === FIX: ЗАПОМИНАЕМ СОСТОЯНИЕ ДО ОТПРАВКИ ===
            pendingUserMessage = text;
            
            // Если это новый чат, мы пока не знаем ID, но флаг pendingChatId будет null до ответа.
            // Но если мы УЖЕ в чате, запоминаем ID.
            if (activeChatId) {
                pendingChatId = activeChatId;
            }

            const loader = createLoadingBlock();

            try {
                const reqIncognito = isIncognito || !currentUser; 
                const uid = (currentUser && !isIncognito) ? currentUser.id : null;

                const res = await fetch('/api/recommend', {
                    method: 'POST', headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ 
                        query: text, user_id: uid, 
                        chat_id: isIncognito ? null : activeChatId, 
                        incognito: reqIncognito
                    })
                });
                
                const data = await res.json();
                
                // === FIX: Удаляем лоадер перед отрисовкой ответа, чтобы не дублировался
                loader.remove();
                
                // Удаляем любые другие лоадеры, которые могли быть восстановлены через loadChat
                const existingLoaders = chatContainer.querySelectorAll('.animate-pulse'); // Ищем блок с "Думает..."
                existingLoaders.forEach(el => {
                    const parent = el.closest('.flex'); // Находим родительский блок сообщения
                    if(parent) parent.remove();
                });

                // Сброс флагов ожидания
                pendingChatId = null;
                pendingUserMessage = null;

                const response = data.response || {};

                // Обновляем историю / ID чата
                // === FIX BUG: Проверяем, не переключился ли пользователь на другой чат (sessionId === activeSessionId)
                const isCurrentSession = (sessionId === activeSessionId);

                if (currentUser && !isIncognito && response.chat_id) {
                    if (wasNewChat || response.is_new) {
                        // Обновляем список истории в любом случае
                         if (!document.getElementById(`chat-item-${response.chat_id}`)) {
                            const placeholders = chatHistoryList.querySelectorAll('.text-center');
                            if (placeholders.length > 0) chatHistoryList.innerHTML = '';
                            renderHistoryItem({id: response.chat_id, title: text});
                        }
                        
                        // Но переключаем активный чат ТОЛЬКО если пользователь никуда не ушел
                        if (isCurrentSession) {
                            activeChatId = response.chat_id;
                            document.querySelectorAll('.history-item').forEach(el => el.classList.remove('bg-zinc-800'));
                            const newItem = document.getElementById(`chat-item-${activeChatId}`);
                            if(newItem) newItem.classList.add('bg-zinc-800');
                        }
                    }
                }

                if(response.error) {
                    showError(response.error);
                } else {
                    // === ЛОГИКА ОТОБРАЖЕНИЯ ===
                    // 1. Если мы все еще в том же сеансе (никуда не уходили) -> печатаем
                    if(isCurrentSession) {
                         await renderResponse(createMessageBlock('ai'), response, sessionId);
                    } 
                    // 2. Если мы уходили, но ВЕРНУЛИСЬ в этот чат (ID совпадают) -> печатаем
                    else if (activeChatId === response.chat_id) {
                         // Мы вернулись в чат. Лоадер мы уже удалили выше.
                         // Просто запускаем печать. Передаем activeSessionId, так как это "текущая" сессия для юзера.
                         await renderResponse(createMessageBlock('ai'), response, activeSessionId); 
                    }
                    // 3. Если мы в другом чате -> ничего не делаем, история уже сохранена на бэке.
                }

            } catch(err) {
                loader.remove();
                pendingChatId = null;
                pendingUserMessage = null;
                if(sessionId === activeSessionId) showError("Ошибка соединения.");
            } finally {
                // Разблокируем ввод только если мы в том же чате
                if(sessionId === activeSessionId) { btn.disabled = false; input.focus(); }
            }
        });

        function createMessageBlock(role) {
            chatContainer.classList.add('active-chat');
            const div = document.createElement('div');
            // Убираем justify-start для AI, чтобы текст шел от левого края, но без иконки
            div.className = `flex gap-4 max-w-3xl mx-auto animate-fade-in ${role==='user'?'justify-end':'justify-start'}`;
            
            const content = document.createElement('div');
            if(role === 'user') {
                content.className = 'py-3 px-5 bg-[#27272a] text-white rounded-2xl rounded-tr-sm max-w-[85%] leading-relaxed shadow-sm border border-zinc-700';
            } else {
                // Для AI просто текст, на всю ширину контейнера (max-w-none)
                content.className = 'py-2 px-0 text-zinc-200 w-full leading-relaxed min-w-0 prose max-w-none';
            }
            div.appendChild(content); 
            chatContainer.appendChild(div); 
            return content;
        }

        function createLoadingBlock() {
            const div = document.createElement('div'); 
            // Без аватарки, просто точки
            div.className="flex gap-4 max-w-3xl mx-auto animate-fade-in pl-1"; 
            div.innerHTML=`
                <div class="flex items-center gap-3 py-2">
                    <div class="flex gap-1">
                        <div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>
                    </div>
                    <span class="text-zinc-500 text-xs animate-pulse">Думает...</span>
                </div>`;
            chatContainer.appendChild(div); 
            setTimeout(() => chatContainer.scrollTop=chatContainer.scrollHeight, 10);
            return div;
        }

        function showError(msg) {
            const div = createMessageBlock('ai');
            div.innerHTML = `<div class="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl text-sm flex items-center gap-3"><i class="ph-bold ph-warning text-lg"></i> ${msg}</div>`;
        }

        async function renderResponse(container, data, sessionId, isInstant=false) {
            if (data.text) {
                // 1. Форматирование + Чипы
                const formattedText = formatAndLinkText(data.text);
                
                // 2. Создаем контейнер
                const p = document.createElement('div'); 
                p.className = 'prose text-zinc-300 w-full max-w-none'; 
                container.appendChild(p);

                if (isInstant) {
                    p.innerHTML = marked.parse(formattedText);
                    //applyMessageStyles(p); // Стили уже в CSS, но можно вызвать для заголовков
                } else {
                    await typeWriter(p, formattedText, sessionId);
                }
            }
        }

        function typeWriter(element, text, sessionId) {
            chatContainer.classList.remove('scroll-smooth');
            
            return new Promise(resolve => {
                let i = 0; 
                const speed = 5; 
                const step = 5; 
                
                function type() {
                    // Если пользователь переключил чат в процессе печати — останавливаем печать
                    if(sessionId && sessionId !== activeSessionId) {
                        chatContainer.classList.add('scroll-smooth'); 
                        return;
                    }

                    const isAtBottom = (chatContainer.scrollHeight - chatContainer.scrollTop - chatContainer.clientHeight) < 100;

                    if(i < text.length) {
                        // Парсим Markdown кусками
                        element.innerHTML = marked.parse(text.substring(0, i + step));
                        i += step; 
                        
                        if (isAtBottom) {
                            chatContainer.scrollTop = chatContainer.scrollHeight; 
                        }
                        setTimeout(type, speed);
                    } else { 
                        element.innerHTML = marked.parse(text);
                        chatContainer.classList.add('scroll-smooth');
                        if (isAtBottom) {
                            chatContainer.scrollTop = chatContainer.scrollHeight;
                        }
                        resolve(); 
                    }
                }
                type();
            });
        }

        function startNewChat() {
            activeChatId = null;
            activeSessionId = Date.now();
            // pendingChatId не сбрасываем глобально, так как запрос может еще идти в фоне
            // но мы сбрасываем UI текущего чата
            
            // === FIX: РАЗБЛОКИРОВКА КНОПКИ ПРИ СОЗДАНИИ НОВОГО ЧАТА ===
            document.getElementById('submitBtn').disabled = false;

            chatContainer.innerHTML = '';
            chatContainer.classList.remove('active-chat'); 
            welcomeMessage.style.display = 'flex';
            chatContainer.appendChild(welcomeMessage);
            document.querySelectorAll('.history-item').forEach(el => el.classList.remove('bg-zinc-800'));
            closeSidebarIfMobile();
            
            // Кнопку сабмита разблокируем, если она была залочена в другом чате
            document.getElementById('submitBtn').disabled = false;
        }