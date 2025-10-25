# 🎥 Tetris com Sistema de Gravação Completo

Um jogo Tetris moderno e responsivo com funcionalidades avançadas de gravação de webcam e captura de tela, perfeito para streamers e criadores de conteúdo!

## ✨ Principais Recursos

### 🎮 Jogo Tetris Completo
- **Responsivo**: Adapta-se a qualquer tamanho de tela
- **Efeitos visuais**: Explosões, partículas e animações
- **Efeitos sonoros**: Sistema de áudio Web Audio API
- **Controles touch**: Gestos swipe para dispositivos móveis
- **Sistema de combos**: Pontuação extra por linhas consecutivas

### 📹 Sistema de Webcam
- **Webcam flutuante**: Posicionável e redimensionável
- **3 tamanhos**: Pequeno (120x90), Médio (160x120), Grande (200x150)
- **4 posições automáticas**: Cantos da tela
- **Arrastar com mouse**: Posicionamento livre
- **Controles integrados**: Botões para tamanho e posição

### ⏺️ Gravação de Tela
- **Captura nativa**: Usando MediaRecorder API
- **Alta qualidade**: Formato WebM com codec VP9
- **Timer em tempo real**: Contador de gravação
- **Indicador visual**: Status da gravação
- **Download automático**: Arquivo pronto para uso

### 🎯 Para Streamers
- **Interface não-intrusiva**: Controles discretos
- **Compatível com OBS**: Funciona como fonte de navegador
- **Qualidade profissional**: Vídeo e áudio sincronizados
- **Webcam overlay**: Perfeito para gameplay

## 🚀 Como Usar

### 1. Configuração Inicial
```bash
# Clone ou baixe os arquivos
cd tetris-game/frontend

# Abra em um servidor web (HTTPS necessário para gravação)
# Opção 1: Python
python -m http.server 8080

# Opção 2: Node.js
npx serve

# Opção 3: Abra recording-demo.html diretamente no navegador
```

### 2. Funcionalidades de Gravação

#### Webcam:
1. Clique no botão 📹 para ativar a webcam
2. Permita o acesso quando solicitado
3. Use 📐 para alterar o tamanho
4. Use 📍 para mudar a posição
5. Arraste a webcam para posicionamento livre

#### Gravação de Tela:
1. Clique no botão ⏺️ para iniciar
2. Selecione a aba/tela a ser capturada
3. O timer mostra o tempo de gravação
4. Clique em ⏹️ para parar
5. Use 💾 para baixar o arquivo

### 3. Controles do Jogo

#### Desktop:
- **Setas**: Movimento e rotação
- **Espaço**: Rotação alternativa
- **P**: Pausar
- **R**: Reiniciar

#### Mobile:
- **Botões touch**: Controles na tela
- **Gestos swipe**: 
  - 👆 Cima = Rotacionar
  - 👇 Baixo = Acelerar
  - 👈👉 Lados = Mover
  - 👆 Toque = Rotacionar

## 📋 Requisitos

### Navegadores Suportados:
- **Chrome**: 72+ (Recomendado)
- **Firefox**: 66+
- **Safari**: 13+
- **Edge**: 79+

### Permissões Necessárias:
- 📹 **Câmera**: Para webcam
- 🎤 **Microfone**: Para áudio da gravação
- 🖥️ **Captura de tela**: Para gravação

### Tecnologias:
- **HTTPS**: Obrigatório para funcionalidades de mídia
- **WebRTC**: Captura de mídia
- **MediaRecorder API**: Gravação nativa
- **Web Audio API**: Efeitos sonoros

## 📱 Responsividade

### Breakpoints:
- **Desktop**: 1024px+ (Layout completo)
- **Tablet**: 768px-1024px (Layout otimizado)
- **Mobile Portrait**: até 768px (Layout vertical)
- **Mobile Landscape**: altura < 600px (Layout horizontal)
- **Small Mobile**: até 480px (Interface compacta)

### Adaptações Mobile:
- Webcam redimensiona automaticamente
- Controles reorganizados
- Botões touch otimizados
- Gestos swipe no canvas

## 🎨 Efeitos Visuais

### Explosões:
- Animações coloridas ao completar linhas
- Partículas com física realista
- Efeito shake no canvas

### Pontuação:
- Números flutuantes
- Efeitos de combo
- Animação especial para TETRIS

### Interface:
- Glow animado no título
- Pulse no game over
- Transições suaves

## 🔊 Sistema de Áudio

### Sons Incluídos:
- **Movimento**: Tom grave para movimentos laterais
- **Rotação**: Tom médio para rotações
- **Queda**: Tom agudo para aceleração
- **Linha**: Melodia para linha completa
- **Tetris**: Sequência especial para 4 linhas
- **Game Over**: Sequência descendente dramática

### Controles:
- Botão 🔊/🔇 para ligar/desligar
- Volume otimizado automaticamente
- Compatível com autoplay policies

## 📁 Estrutura de Arquivos

```
frontend/
├── tetris.html             # Jogo principal
├── style.css              # Estilos completos
├── script.js              # Lógica do jogo e gravação
├── test.html              # Teste de responsividade
├── recording-demo.html    # Demonstração das funcionalidades
└── RECORDING-README.md    # Este arquivo
```

## 🛠️ Personalização

### Cores e Temas:
- Edite `style.css` para alterar cores
- Variáveis CSS para fácil customização
- Gradientes e efeitos personalizáveis

### Sons:
- Modifique frequências em `script.js`
- Adicione novos sons na função `createSounds()`
- Controle de volume individual

### Gameplay:
- Velocidades de queda configuráveis
- Sistema de pontuação modificável
- Novos tipos de peças possíveis

## 🐛 Solução de Problemas

### Webcam não funciona:
1. Verifique permissões do navegador
2. Teste em HTTPS ou localhost
3. Verifique se a câmera não está em uso

### Gravação não inicia:
1. Use navegador compatível (Chrome recomendado)
2. Certifique-se que está em HTTPS
3. Permita captura de tela quando solicitado

### Áudio não funciona:
1. Clique no botão de áudio 🔊
2. Interaja com a página primeiro (política de autoplay)
3. Verifique volume do sistema

### Performance:
1. Feche outras abas do navegador
2. Use Chrome para melhor performance
3. Reduza qualidade da gravação se necessário

## 🎯 Para Streamers

### Configuração OBS:
1. Adicione fonte "Navegador"
2. URL: caminho para `tetris.html`
3. Resolução: 1920x1080 recomendada
4. Use webcam integrada ou fonte separada

### Dicas de Streaming:
- Position webcam no canto preferido
- Use qualidade máxima para melhor visual
- Teste áudio antes de começar stream
- Grave localmente como backup

## 🤝 Contribuição

Sinta-se à vontade para:
- Reportar bugs
- Sugerir melhorias
- Adicionar novos recursos
- Melhorar a documentação

## 📄 Licença

Este projeto é de código aberto. Use livremente para projetos pessoais ou comerciais.

---

**Feito com ❤️ para a comunidade de gamedev e streamers!**

🎮 **Divirta-se jogando e gravando suas melhores partidas!** 🎥