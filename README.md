# MOVly player

MOVly player é um player simples para Windows focado especialmente em arquivos `.MOV` com codec HEVC/H.265 que nem sempre abrem corretamente nos players nativos do Windows.

O objetivo do app é permitir que o usuário baixe o instalador, instale e comece a assistir ou converter seus arquivos sem precisar clonar o projeto, instalar Node.js, baixar codecs ou configurar ferramentas extras.

## O que o app faz

- Reproduz videos `.mov`, `.mp4`, `.m4v`, `.hevc`, `.h265`, `.mkv` e `.avi`.
- Abre fotos `.heic` e `.heif` gravadas no iPhone.
- Usa o mpv como engine de reprodução para lidar melhor com videos MOV/HEVC.
- Permite controlar reprodução, volume, progresso, tela cheia e velocidade.
- Converte videos para MP4 compatível com H.264 e audio AAC.
- Integra-se ao Windows para abrir arquivos pelo menu `Abrir com > MOVly player`.

## Como instalar

Baixe o instalador `MOVly Player.exe` na pagina de Releases do GitHub e execute o arquivo.

Depois da instalação, o app fica disponivel no menu Iniciar e pode ser usado diretamente. Também é possivel clicar com o botão direito em um arquivo de video ou imagem suportado e escolher `Abrir com > MOVly Player`.

## O que vem incluido

O instalador já inclui tudo que o app precisa para funcionar:

- O aplicativo MOVly Player.
- O runtime do Electron.
- O mpv para reprodução dos videos.
- O FFmpeg para conversão para MP4 compatível.
- Os icones e associações de arquivo do Windows.

## Conversão para MP4

Quando um video precisa ser compartilhado em algum lugar que não aceita bem MOV/HEVC, use o botão `Converter para MP4 compativel`.

O app gera um arquivo MP4 com video H.264, pixel format `yuv420p` e audio AAC, que costuma funcionar melhor em navegadores, redes sociais, editores e players comuns.

## Observação sobre segurança do Windows

Como o app está sendo distribuido sem assinatura digital, o Windows SmartScreen pode exibir um aviso na primeira instalacao. Isso não impede o funcionamento do app, mas e um comportamento comum em aplicativos independentes que ainda nao possuem certificado de assinatura de codigo.
