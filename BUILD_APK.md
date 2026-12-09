# Guia de Build do APK Android — Aprova10

Este guia mostra como gerar o arquivo instalável `app-debug.apk` do **Aprova10** automaticamente pelo **GitHub Actions** (sem precisar instalar o Android Studio) ou localmente na sua máquina.

---

## Opção 1: Gerar e baixar o APK pelo GitHub Actions (Recomendado)

O projeto já inclui o workflow `.github/workflows/build-apk.yml` configurado com:
- Node.js 22 e Java 21 (Temurin);
- Aceite automático das licenças do Android SDK pré-instalado no runner;
- Espelho Google Maven Central (`https://maven-central.storage-download.googleapis.com/maven2/`) configurado no `android/build.gradle` e via Gradle `init.d` para evitar erros `HTTP 429`;
- Build automatizado do Capacitor + `./gradlew assembleDebug --no-daemon --max-workers=2`.

### Passo a passo

1. Envie o repositório para o GitHub na branch `main` ou `master`.
2. O build inicia automaticamente a cada `push`. Você também pode disparar manualmente:
   - Acesse a aba **Actions** no repositório do GitHub;
   - Clique em **Build Android Debug APK** no menu lateral esquerdo;
   - Clique no botão **Run workflow** e confirme.
3. Aguarde a conclusão do job `build-apk`.
4. Ao final da execução, role até a seção **Artifacts** na parte inferior da página da run.
5. Baixe o artefato **`aprova10-debug-apk`**, extraia o `.zip` e transfira o `app-debug.apk` para o celular Android.
6. No Android, abra o arquivo `.apk` e autorize a instalação de fontes desconhecidas quando solicitado.

---

## Opção 2: Gerar o APK localmente

### Pré-requisitos
- Node.js 22+
- JDK 21 (Temurin)
- Android SDK / Android Studio instalado com `ANDROID_HOME` configurado

### Comandos

```bash
# 1. Instalar dependências
npm install --legacy-peer-deps

# 2. Compilar web e sincronizar projeto Android
npm run android:sync

# 3. Gerar APK de debug pela linha de comando
cd android
./gradlew assembleDebug --no-daemon --max-workers=2
```

O APK gerado estará em:
`android/app/build/outputs/apk/debug/app-debug.apk`

Para abrir diretamente no Android Studio:
```bash
npm run android:open
```

---

## Observação sobre IA no APK Offline

No celular instalado via APK, todo o banco de questões, meta diária offline, histórico, gráfico de desempenho, temas e exportação/importação JSON/CSV funcionam **100% offline**. Para utilizar os botões de geração via IA (Gemini), é necessário que o app acesse um servidor backend com a `GEMINI_API_KEY` configurada.
