document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const screens = {
        input: document.getElementById('input-screen'),
        processing: document.getElementById('processing-screen'),
        output: document.getElementById('output-screen')
    };

    const situationInput = document.getElementById('situation-input');
    const helpBtn = document.getElementById('help-btn');
    const demoBtn = document.getElementById('demo-btn');
    const backBtn = document.getElementById('back-btn');

    // Output Elements
    const outSituation = document.getElementById('out-situation');
    const outRisk = document.getElementById('out-risk');
    const outSignals = document.getElementById('out-signals');
    const outActions = document.getElementById('out-actions');
    const outSteps = document.getElementById('out-steps');

    // Event Listeners
    helpBtn.addEventListener('click', handleHelp);
    demoBtn.addEventListener('click', handleDemo);
    backBtn.addEventListener('click', () => showScreen('input'));

    // Navigation function
    function showScreen(screenId) {
        Object.values(screens).forEach(screen => screen.classList.remove('active'));
        screens[screenId].classList.add('active');
        
        if (screenId === 'input') {
            situationInput.focus();
        }
    }

    // Demo Data
    const demoScenario = "My elderly neighbor fell in the kitchen. She's conscious but can't move her left leg and is in severe pain. There's some bruising but no heavy bleeding.";

    function handleDemo() {
        situationInput.value = demoScenario;
        handleHelp();
    }

    async function handleHelp() {
        const input = situationInput.value.trim();
        if (!input) {
            situationInput.classList.add('error');
            setTimeout(() => situationInput.classList.remove('error'), 500);
            return;
        }

        showScreen('processing');
        await simulateProcessing();
        
        const assessment = generateAssessment(input);
        displayAssessment(assessment);
        showScreen('output');
    }

    async function simulateProcessing() {
        const steps = [
            document.getElementById('step-1'),
            document.getElementById('step-2'),
            document.getElementById('step-3')
        ];

        for (let i = 0; i < steps.length; i++) {
            steps[i].classList.add('active');
            await new Promise(resolve => setTimeout(resolve, 800));
            if (i < steps.length - 1) {
                // steps[i].classList.remove('active'); // Keep them active as they complete
            }
        }
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Reset steps for next time
        steps.forEach(s => s.classList.remove('active'));
    }

    function generateAssessment(input) {
        // Simple logic to simulate AI processing
        const isCritical = input.toLowerCase().includes('collapse') || 
                           input.toLowerCase().includes('breath') || 
                           input.toLowerCase().includes('chest') ||
                           input.toLowerCase().includes('heart');

        const assessment = {
            situation: input.length > 100 ? input.substring(0, 100) + '...' : input,
            risk: isCritical ? 'CRITICAL' : 'URGENT',
            signals: [
                "Mechanism of injury identified",
                "Patient state assessed",
                "Environmental factors considered"
            ],
            actions: isCritical ? [
                "Call 911 immediately if not already done.",
                "Check for breathing and pulse.",
                "If no pulse, start CPR (30 compressions, 2 breaths).",
                "Do not move the person unless in immediate danger."
            ] : [
                "Keep the person calm and warm.",
                "Do not attempt to move the injured limb.",
                "Apply clean dressing if any minor bleeding occurs.",
                "Monitor consciousness level until help arrives."
            ],
            nextSteps: isCritical ? 
                "Emergency services are being notified in this simulation. Prepare for ambulance arrival." : 
                "Transport to the nearest Urgent Care or Emergency Room for evaluation."
        };

        return assessment;
    }

    function displayAssessment(data) {
        outSituation.textContent = data.situation;
        outRisk.textContent = data.risk;
        outRisk.className = 'risk-badge ' + (data.risk === 'CRITICAL' ? 'risk-critical' : 'risk-medium');
        
        outSignals.innerHTML = data.signals.map(s => `<li>${s}</li>`).join('');
        outActions.innerHTML = data.actions.map(a => `<li>${a}</li>`).join('');
        outSteps.textContent = data.nextSteps;
    }
});
