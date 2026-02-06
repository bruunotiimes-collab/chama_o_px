document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('pxForm');
    const steps = document.querySelectorAll('.step');
    const formSteps = document.querySelectorAll('.form-step');
    const nextBtns = document.querySelectorAll('.next-btn');
    const prevBtns = document.querySelectorAll('.prev-btn');
    const progressFill = document.getElementById('progressFill');

    let currentStep = 1;
    const totalSteps = 5;

    // Initialize
    updateProgress();

    // Next Button Event Listeners
    nextBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (validateStep(currentStep)) {
                if (currentStep < totalSteps) {
                    currentStep++;
                    updateFormSteps();
                    updateProgress();
                    if (currentStep === 5) {
                        populateReview();
                    }
                }
            }
        });
    });

    // Previous Button Event Listeners
    prevBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (currentStep > 1) {
                currentStep--;
                updateFormSteps();
                updateProgress();
            }
        });
    });

    // Form Submission - Firebase Integration
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log('🚀 FORM SUBMIT - Botão clicado!');

        const submitBtn = form.querySelector('.btn-success');
        const originalBtnContent = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Enviando... <span class="material-icons-round">hourglass_empty</span>';

        try {
            // Verificar se Firebase está disponível
            console.log('🔥 Verificando Firebase...');
            if (typeof firebase === 'undefined') {
                throw new Error('Firebase SDK não carregado!');
            }
            console.log('✅ Firebase SDK OK');

            if (typeof db === 'undefined') {
                throw new Error('Firestore (db) não inicializado!');
            }
            console.log('✅ Firestore (db) OK');

            const formData = getFormData();
            console.log('📋 Dados do formulário:', formData);

            formData.dataCriacao = new Date().toISOString();
            formData.status = 'pendente';
            formData.id = Date.now().toString();

            console.log('📤 Enviando para Firestore...');
            const docRef = await db.collection('solicitacoes').add(formData);
            console.log('✅ Documento salvo com ID:', docRef.id);

            showSuccessMessage();
            form.reset();
            currentStep = 1;
            updateFormSteps();
            updateProgress();
        } catch (error) {
            console.error('❌ ERRO ao enviar:', error);
            console.error('❌ Mensagem:', error.message);
            console.error('❌ Stack:', error.stack);
            showErrorMessage('Erro ao enviar solicitação. Verifique sua conexão e tente novamente. Erro: ' + error.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnContent;
        }
    });

    // Functions
    function updateFormSteps() {
        formSteps.forEach(step => {
            step.classList.remove('active');
            if (parseInt(step.id.replace('step', '')) === currentStep) {
                step.classList.add('active');
            }
        });

        // Scroll to top of form
        document.querySelector('.main-container').scrollIntoView({ behavior: 'smooth' });
    }

    function updateProgress() {
        // Update Stepper UI
        steps.forEach(step => {
            const stepNum = parseInt(step.dataset.step);
            step.classList.remove('active', 'completed');
            if (stepNum < currentStep) {
                step.classList.add('completed');
            } else if (stepNum === currentStep) {
                step.classList.add('active');
            }
        });

        // Update Progress Bar
        const progressPercentage = ((currentStep - 1) / (totalSteps - 1)) * 100;
        progressFill.style.width = `${progressPercentage}%`;
    }

    function validateStep(step) {
        const currentStepEl = document.getElementById(`step${step}`);
        const inputs = currentStepEl.querySelectorAll('input[required], select[required], textarea[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                shakeInput(input);
            } else {
                // Email validation for specific field
                if (input.type === 'email' && !validateEmail(input.value)) {
                    isValid = false;
                    shakeInput(input);
                }
            }
        });

        return isValid;
    }

    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    function shakeInput(input) {
        input.parentElement.classList.add('error-shake');
        input.style.borderColor = 'var(--error-color)';

        setTimeout(() => {
            input.parentElement.classList.remove('error-shake');
            input.style.borderColor = 'transparent';
        }, 500);

        // Add quick wobble animation via CSS class if needed, or just basic border color change
        // Since we didn't add @keyframes shake in CSS, we'll stick to border color for now
        // Let's rely on the visual cue.
    }

    function getFormData() {
        const formData = new FormData(form);
        const data = {};
        formData.forEach((value, key) => {
            data[key] = value;
        });
        return data;
    }

    function populateReview() {
        document.getElementById('review-solicitante').textContent = document.getElementById('solicitante').value;
        document.getElementById('review-email').textContent = document.getElementById('email').value;

        const tipoServico = document.getElementById('tipo_servico');
        document.getElementById('review-tipo').textContent = tipoServico.options[tipoServico.selectedIndex].text;

        const cnh = document.getElementById('categoria_cnh');
        document.getElementById('review-cnh').textContent = cnh.value || 'N/A';

        const veiculo = document.getElementById('tipo_veiculo');
        document.getElementById('review-veiculo').textContent = veiculo.options[veiculo.selectedIndex].text;

        document.getElementById('review-placa').textContent = document.getElementById('placa').value || '---';
        document.getElementById('review-frota').textContent = document.getElementById('frota').value || '---';

        document.getElementById('review-origem').textContent = document.getElementById('origem').value;
        document.getElementById('review-destino').textContent = document.getElementById('destino').value;

        const dataInicio = new Date(document.getElementById('data_inicio').value);
        document.getElementById('review-data').textContent = dataInicio.toLocaleDateString('pt-BR');
        document.getElementById('review-hora').textContent = document.getElementById('horario').value || '--:--';
    }

    // Success Modal
    function showSuccessMessage() {
        const modal = document.createElement('div');
        modal.className = 'feedback-modal success-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="material-icons-round modal-icon success-icon">check_circle</span>
                <h3>Solicitação Enviada!</h3>
                <p>Sua solicitação foi registrada com sucesso e será analisada em breve.</p>
                <button class="btn btn-primary" onclick="this.closest('.feedback-modal').remove()">
                    OK <span class="material-icons-round">done</span>
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    }

    // Error Modal
    function showErrorMessage(msg) {
        const modal = document.createElement('div');
        modal.className = 'feedback-modal error-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="material-icons-round modal-icon error-icon">error</span>
                <h3>Ops! Algo deu errado</h3>
                <p>${msg}</p>
                <button class="btn btn-secondary" onclick="this.closest('.feedback-modal').remove()">
                    Fechar <span class="material-icons-round">close</span>
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    }
});
