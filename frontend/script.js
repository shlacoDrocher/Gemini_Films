
        let currentUser = JSON.parse(localStorage.getItem('gemini_user') || 'null');
        let activeChatId = null;
        let activeSessionId = Date.now();
        let isIncognito = false;
        let chatToDeleteId = null;
        let chatToDeleteElement = null;
        
        // Переменная для отслеживания чата, в котором идет генерация
        let pendingChatId = null; 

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
                    // Увеличили скорость пульсации (было 0.03 + 0.01)
                    pulseSpeed: Math.random() * 0.05 + 0.02, 
                    resetting: false 
                });
            }
        }

        function createComet() {
            const startX = Math.random() * width;
            const angle = Math.PI / 2 + (Math.random() * 0.5 - 0.25); 
            
            comets.push({
                x: startX,
                y: -100,
                length: Math.random() * 150 + 100, 
                speed: Math.random() * 5 + 6, 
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

                // Если звезда почти погасла, перемещаем её
                if (alpha < 0.05) {
                    if (!star.resetting) {
                        star.x = Math.random() * width;
                        star.y = Math.random() * height;
                        star.radius = Math.random() * 1.2 + 0.3;
                        // При сбросе тоже даем новую скорость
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
            // Шанс 0.002 (примерно раз в 8-10 секунд)
            if (Math.random() < 0.002) createComet(); 
            
            for (let i = comets.length - 1; i >= 0; i--) {
                let c = comets[i];
                
                c.x += Math.cos(c.angle) * c.speed;
                c.y += Math.sin(c.angle) * c.speed;
                
                if (c.y < height * 0.2) {
                    c.opacity = Math.min(1, c.opacity + 0.05);
                } else if (c.y > height * 0.6) {
                    c.opacity = Math.max(0, c.opacity - 0.02);
                }
                
                if (c.opacity <= 0 && c.y > height * 0.6 || c.x > width + 100 || c.x < -100 || c.y > height + 100) {
                    comets.splice(i, 1);
                    continue;
                }

                const endX = c.x - Math.cos(c.angle) * c.length;
                const endY = c.y - Math.sin(c.angle) * c.length;

                const gradient = ctx.createLinearGradient(c.x, c.y, endX, endY);
                gradient.addColorStop(0, `rgba(255, 255, 255, ${c.opacity})`);
                gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

                ctx.strokeStyle = gradient;
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(c.x, c.y);
                ctx.lineTo(endX, endY);
                ctx.stroke();
            }

            requestAnimationFrame(animate);
        }

        // === 1. ФУНКЦИИ ФОРМАТИРОВАНИЯ И СТИЛИЗАЦИИ ===
        
        function formatAndLinkText(text) {
            if (!text) return text;
            
            // 1. Сначала добавляем переносы строк перед эмодзи, чтобы список был красивым
            let formatted = text
                .replace(/([^\n])\s*(📅)/g, '$1\n$2') // Год
                .replace(/([^\n])\s*(🎭)/g, '$1\n$2') // Жанр
                .replace(/([^\n])\s*(⭐️)/g, '$1\n$2') // Рейтинг
                .replace(/([^\n])\s*(📖)/g, '$1\n$2') // Описание
                .replace(/(\n|^)(\d+\.\s+🎬)/g, '\n$2'); // Отступ перед названием

            // 2. Превращаем "🎬 Название" в красивый чип (кнопку)
            formatted = formatted.replace(
                /(🎬)\s*([^\n]+)/g, 
                (match, icon, title) => {
                    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(title + " смотреть")}`;
                    // Используем класс movie-link-chip из CSS
                    return `<a href="${searchUrl}" target="_blank" class="movie-link-chip"><i class="ph-fill ph-play-circle"></i> ${title.trim()}</a>`;
                }
            );

            return formatted;
        }

        function applyMessageStyles(element) {
            // В принципе, основные стили теперь в CSS (.movie-link-chip), но остальное оставим
            element.querySelectorAll('h3').forEach(h => {
                h.classList.add('text-lg', 'font-bold', 'text-white', 'mt-4', 'mb-2');
            });
            element.querySelectorAll('strong').forEach(s => {
                s.classList.add('text-white', 'font-semibold');
            });
            element.querySelectorAll('ul').forEach(u => {
                u.classList.add('list-disc', 'pl-5', 'space-y-1', 'text-zinc-300');
            });
        }

        // === 2. INIT ===
        document.addEventListener('DOMContentLoaded', () => {
            initCanvas(); // Запускаем звезды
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

        // Password Toggle Logic
        function togglePassword(inputId, btn) {
            const input = document.getElementById(inputId);
            const icon = btn.querySelector('i');
            if (input.type === "password") {
                input.type = "text";
                icon.classList.replace('ph-eye-slash', 'ph-eye');
                btn.classList.replace('text-zinc-500', 'text-white');
            } else {
                input.type = "password";
                icon.classList.replace('ph-eye', 'ph-eye-slash');
                btn.classList.replace('text-white', 'text-zinc-500');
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

            document.querySelectorAll('.history-item').forEach(el => el.classList.remove('bg-zinc-800'));
            const activeItem = document.getElementById(`chat-item-${chatId}`);
            if (activeItem) activeItem.classList.add('bg-zinc-800');

            chatContainer.innerHTML = '';
            welcomeMessage.style.display = 'none';
            // Временно показываем простой лоадер или пустой экран пока грузится история
            const loader = createLoadingBlock(); 
            closeSidebarIfMobile();

            try {
                const res = await fetch(`/api/chat/${chatId}?user_id=${currentUser.id}`);
                const data = await res.json();
                loader.remove(); 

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
                    chatContainer.innerHTML = ''; // Очищаем, если пусто
                    // Но! Если ничего нет, но мы знаем что идет генерация для этого чата
                    // (например, только что создан), мы должны показать лоадер ниже
                }

                // === FIX: Если мы вернулись в чат, а нейросеть все еще думает ===
                if (pendingChatId === chatId) {
                    createLoadingBlock();
                }

            } catch (err) {
                loader.remove();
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
            
            const loader = createLoadingBlock();

            try {
                const reqIncognito = isIncognito || !currentUser; 
                const uid = (currentUser && !isIncognito) ? currentUser.id : null;

                // Если это новый чат, мы еще не знаем ID, но мы должны пометить, 
                // что "какой-то" процесс идет. Но реальный ID мы получим только после ответа :(
                // Однако, если чат уже существует:
                if (activeChatId) {
                    pendingChatId = activeChatId;
                }

                const res = await fetch('/api/recommend', {
                    method: 'POST', headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ 
                        query: text, user_id: uid, 
                        chat_id: isIncognito ? null : activeChatId, 
                        incognito: reqIncognito
                    })
                });
                
                const data = await res.json();
                loader.remove();
                
                // Сброс флага ожидания
                pendingChatId = null;

                const response = data.response || {};

                // Обновляем историю / ID чата
                if (currentUser && !isIncognito && response.chat_id) {
                    if (wasNewChat || response.is_new) {
                        activeChatId = response.chat_id;
                        document.querySelectorAll('.history-item').forEach(el => el.classList.remove('bg-zinc-800'));
                        
                        if (!document.getElementById(`chat-item-${activeChatId}`)) {
                            const placeholders = chatHistoryList.querySelectorAll('.text-center');
                            if (placeholders.length > 0) chatHistoryList.innerHTML = '';
                            renderHistoryItem({id: activeChatId, title: text});
                            const newItem = document.getElementById(`chat-item-${activeChatId}`);
                            if(newItem) newItem.classList.add('bg-zinc-800');
                        }
                    }
                }

                if(response.error) {
                    showError(response.error);
                } else {
                    // === ЛОГИКА ОТОБРАЖЕНИЯ ===
                    // 1. Если мы все еще в том же "сеансе" (пользователь не переключался)
                    if(sessionId === activeSessionId) {
                         await renderResponse(createMessageBlock('ai'), response, sessionId);
                    } 
                    // 2. Если пользователь переключился и ВЕРНУЛСЯ (activeChatId совпадает с ответом)
                    // Мы просто рендерим ответ сразу (без печатания), так как он "прилетел"
                    else if (activeChatId === response.chat_id) {
                         await renderResponse(createMessageBlock('ai'), response, null, true);
                    }
                    // 3. Если пользователь вообще в другом чате — ничего не делаем, 
                    // история сохранена на сервере, при следующем заходе loadChat все покажет.
                }

            } catch(err) {
                loader.remove();
                pendingChatId = null;
                if(sessionId === activeSessionId) showError("Ошибка соединения.");
            } finally {
                // Разблокируем ввод только если мы в том же чате
                if(sessionId === activeSessionId) { btn.disabled = false; input.focus(); }
                // Если мы ушли в другой чат, кнопку там не трогаем (она и так активна)
            }
        });

        function createMessageBlock(role) {
            chatContainer.classList.add('active-chat');
            const div = document.createElement('div');
            // Убираем justify-start для AI, чтобы текст шел от левого края, но без иконки
            div.className = `flex gap-4 max-w-3xl mx-auto animate-fade-in ${role==='user'?'justify-end':'justify-start'}`;
            
            // === ИЗМЕНЕНИЕ: Убрана аватарка AI ===
            // Раньше тут был if(role === 'ai') { ...avatar... }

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
                        // Обратите внимание: сложные HTML теги (как наши ссылки-чипы) могут ломаться при посимвольном выводе,
                        // если они попадают на разрыв. 
                        // Для идеальной работы typeWriter с HTML тегами нужен сложный парсер.
                        // Здесь мы используем упрощенный вариант:
                        // marked.parse может закрывать теги автоматически.
                        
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
            pendingChatId = null; // Сбрасываем ожидание
            chatContainer.innerHTML = '';
            chatContainer.classList.remove('active-chat'); 
            welcomeMessage.style.display = 'flex';
            chatContainer.appendChild(welcomeMessage);
            document.querySelectorAll('.history-item').forEach(el => el.classList.remove('bg-zinc-800'));
            closeSidebarIfMobile();
            
            // Кнопку сабмита разблокируем, если она была залочена в другом чате
            document.getElementById('submitBtn').disabled = false;
        }