import asyncio

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Run the Poytaxt Telegram bot via aiogram 3 long polling."

    def handle(self, *args, **options):
        token = getattr(settings, "TELEGRAM_BOT_TOKEN", "").strip()
        if not token:
            raise CommandError(
                "TELEGRAM_BOT_TOKEN is not set. Add it to your .env file before running the bot."
            )

        from aiogram import Bot, Dispatcher
        from apps.bot.handlers import router

        async def _run():
            bot = Bot(token=token)
            dp = Dispatcher()
            dp.include_router(router)
            self.stdout.write(self.style.SUCCESS("Poytaxt Telegram bot started (long polling)..."))
            await dp.start_polling(bot)

        asyncio.run(_run())
