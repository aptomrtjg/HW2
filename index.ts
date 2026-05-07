import { Bot, Context, session, type SessionFlavor } from "grammy";
import {
  type Conversation,
  type ConversationFlavor,
  conversations,
  createConversation,
} from "@grammyjs/conversations";

// 1. Types and Session Definition
interface Profile {
  age: number;
  height: number;
  weight: number;
  sex: "male" | "female";
  activity: "low" | "light" | "medium" | "high";
  bmr: number;
  tdee: number;
}

interface SessionData {
  profile?: Profile;
}

interface MyContext extends Context, SessionFlavor<SessionData>, ConversationFlavor<MyContext> {}
type MyConversation = Conversation<MyContext>;

// 2. Constants
const BOT_TOKEN = "8779467823:AAGdegsF47y3qdWz7pgUm7tZ_q0SVTMNMdQ";

const ACTIVITY_FACTORS = {
  low: 1.2,
  light: 1.375,
  medium: 1.55,
  high: 1.725,
};

// 3. Core Logic Functions
function calculateBMR(weight: number, height: number, age: number, sex: "male" | "female"): number {
  if (sex === "male") {
    // BMR = 10 × weight + 6.25 × height − 5 × age + 5
    return 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    // BMR = 10 × weight + 6.25 × height − 5 × age − 161
    return 10 * weight + 6.25 * height - 5 * age - 161;
  }
}

function calculateTDEE(bmr: number, activity: keyof typeof ACTIVITY_FACTORS): number {
  return bmr * ACTIVITY_FACTORS[activity];
}

// 4. Conversation Flow
async function setProfileConversation(conversation: MyConversation, ctx: MyContext) {
  // --- Age ---
  await ctx.reply("1️⃣ Введіть ваш вік (від 10 до 100 років):");
  let age: number;
  while (true) {
    const { message } = await conversation.wait();
    const input = message?.text || "";
    age = parseInt(input);
    if (!isNaN(age) && age >= 10 && age <= 100) break;
    await ctx.reply("❌ Некоректне значення. Будь ласка, введіть число від 10 до 100:");
  }

  // --- Height ---
  await ctx.reply("2️⃣ Введіть ваш зріст у см (від 100 до 250):");
  let height: number;
  while (true) {
    const { message } = await conversation.wait();
    const input = message?.text || "";
    height = parseInt(input);
    if (!isNaN(height) && height >= 100 && height <= 250) break;
    await ctx.reply("❌ Некоректне значення. Будь ласка, введіть число від 100 до 250:");
  }

  // --- Weight ---
  await ctx.reply("3️⃣ Введіть вашу вагу у кг (від 30 до 300):");
  let weight: number;
  while (true) {
    const { message } = await conversation.wait();
    const input = message?.text || "";
    weight = parseInt(input);
    if (!isNaN(weight) && weight >= 30 && weight <= 300) break;
    await ctx.reply("❌ Некоректне значення. Будь ласка, введіть число від 30 до 300:");
  }

  // --- Sex ---
  await ctx.reply("4️⃣ Введіть вашу стать (male / female):");
  let sex: "male" | "female";
  while (true) {
    const { message } = await conversation.wait();
    const input = message?.text?.toLowerCase() || "";
    if (input === "male" || input === "female") {
      sex = input as "male" | "female";
      break;
    }
    await ctx.reply("❌ Будь ласка, введіть 'male' або 'female':");
  }

  // --- Activity ---
  await ctx.reply("5️⃣ Оберіть рівень активності (low, light, medium, high):\n\n" +
    "• low -> 1.2 (мінімальна)\n" +
    "• light -> 1.375 (низька)\n" +
    "• medium -> 1.55 (середня)\n" +
    "• high -> 1.725 (висока)");
  let activity: keyof typeof ACTIVITY_FACTORS;
  while (true) {
    const { message } = await conversation.wait();
    const input = message?.text?.toLowerCase() || "";
    if (input in ACTIVITY_FACTORS) {
      activity = input as keyof typeof ACTIVITY_FACTORS;
      break;
    }
    await ctx.reply("❌ Будь ласка, введіть одне з значень: low, light, medium, high:");
  }

  // Calculations
  const bmr = calculateBMR(weight, height, age, sex);
  const tdee = calculateTDEE(bmr, activity);

  // Saving to session
  ctx.session.profile = {
    age,
    height,
    weight,
    sex,
    activity,
    bmr,
    tdee,
  };

  await ctx.reply(`✅ Профіль успішно налаштовано!

📊 Результати:
BMR (Базальний метаболізм): ${bmr.toFixed(2)} ккал
TDEE (Добова норма калорій): ${tdee.toFixed(2)} ккал

Ви можете переглянути свої дані в будь-який момент за допомогою /my_profile.`);
}

// 5. Bot Initialization
const bot = new Bot<MyContext>(BOT_TOKEN);

// Install session and conversation plugins
bot.use(session({ initial: () => ({}) }));
bot.use(conversations());
bot.use(createConversation(setProfileConversation, "set_profile_conv"));

// 6. Commands
bot.command("start", (ctx) => {
  return ctx.reply("Привіт! Я твій помічник для підрахунку калорій 🍎\n\nСкористайся командою /set_profile, щоб налаштувати свій профіль та дізнатися норму калорій.");
});

bot.command("set_profile", async (ctx) => {
  await ctx.conversation.enter("set_profile_conv");
});

bot.command("my_profile", (ctx) => {
  const profile = ctx.session.profile;
  if (!profile) {
    return ctx.reply("⚠️ Твій профіль ще не налаштований. Використай /set_profile, щоб почати.");
  }

  return ctx.reply(`🗂 Ваш профіль:
• Вік: ${profile.age}
• Зріст: ${profile.height} см
• Вага: ${profile.weight} кг
• Стать: ${profile.sex === "male" ? "Чоловіча (male)" : "Жіноча (female)"}
• Рівень активності: ${profile.activity}
--------------------------
• BMR: ${profile.bmr.toFixed(2)} ккал
• TDEE: ${profile.tdee.toFixed(2)} ккал`);
});

bot.command("help", (ctx) => {
    return ctx.reply("Доступні команди:\n/start - Початок роботи\n/set_profile - Налаштувати профіль\n/my_profile - Мої дані\n/help - Допомога");
});

// 7. Start Bot
console.log("Калорійний бот запускається...");
bot.start().catch((err) => {
  console.error("Помилка при запуску бота:", err);
});
