const { access } = require('node:fs/promises');
const { SlashCommandBuilder } = require('@discordjs/builders');
const { Permissions } = require('discord.js');
const { streamTrigger } = require('../../musicdata/functions/stream.js');
const { audioTestPath } = require('../../musicdata/functions/audio-test-source.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('audiotest')
        .setDescription('같은 로컬 오디오로 재인코딩과 원본 통과를 비교합니다.')
        .addStringOption(option => option.setName('mode')
            .setDescription('비교할 재생 방식')
            .setRequired(true)
            .addChoices(
                { name: '기존 재인코딩', value: 'reencode' },
                { name: 'Opus 원본 통과', value: 'direct' }
            )),
    async execute(interaction) {
        if (interaction.guildId !== process.env.DEVGUILD_ID ||
            !interaction.memberPermissions?.has(Permissions.FLAGS.MANAGE_GUILD)) {
            return interaction.reply({ content: '개발 서버 관리자만 오디오 테스트를 실행할 수 있어요.', ephemeral: true });
        }

        await interaction.deferReply();
        try {
            await access(audioTestPath);
        } catch {
            return interaction.editReply('컨테이너에 yanineko-audiotest.webm 테스트 파일을 먼저 넣어주세요.');
        }
        await streamTrigger(interaction, '', 'command', {
            audioTestMode: interaction.options.getString('mode', true)
        });
    }
};
