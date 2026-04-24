import cron from 'node-cron';
import { feeGeneratorService } from '../services/feeGenerator';

/**
 * Fee Generation Cron Jobs
 * - Month end (last day 11:59 PM): Process meal adjustments
 * - Month start (1st day 12:01 AM): Generate next month fees
 */

// Function to check if today is the last day of the month
const isLastDayOfMonth = (): boolean => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return today.getMonth() !== tomorrow.getMonth();
};

// Function to check if today is the 1st day of the month
const isFirstDayOfMonth = (): boolean => {
    const today = new Date();
    return today.getDate() === 1;
};

// Run every day at 11:59 PM - Check if last day, then process meal adjustments
cron.schedule('59 23 * * *', async () => {
    if (isLastDayOfMonth()) {
        console.log('========================================');
        console.log('🔄 CRON JOB: Processing month-end meal adjustments...');
        console.log(`⏰ Time: ${new Date().toISOString()}`);
        console.log('========================================');

        try {
            const result = await feeGeneratorService.processPreviousMonthMealAdjustments();
            console.log('✅ Meal adjustment completed:', result.stats);
        } catch (error) {
            console.error('❌ Meal adjustment failed:', error);
        }
    }
});

// Run every day at 12:01 AM - Check if 1st day, then generate next month fees
cron.schedule('1 0 * * *', async () => {
    if (isFirstDayOfMonth()) {
        console.log('========================================');
        console.log('💰 CRON JOB: Generating next month fees...');
        console.log(`⏰ Time: ${new Date().toISOString()}`);
        console.log('========================================');

        try {
            const result = await feeGeneratorService.generateNextMonthFees();
            console.log('✅ Fee generation completed:', result.stats);
        } catch (error) {
            console.error('❌ Fee generation failed:', error);
        }
    }
});

// Run at 12:05 AM on 1st day (fallback)
cron.schedule('5 0 * * *', async () => {
    if (isFirstDayOfMonth()) {
        console.log('========================================');
        console.log('💰 CRON JOB: Generating current month fees (fallback)...');
        console.log(`⏰ Time: ${new Date().toISOString()}`);
        console.log('========================================');

        try {
            const result = await feeGeneratorService.generateFeesForAllStudents();
            console.log('✅ Current month fee generation completed:', result.stats);
        } catch (error) {
            console.error('❌ Current month fee generation failed:', error);
        }
    }
});

// Run every day at 1:00 AM to check and generate missing fees
cron.schedule('0 1 * * *', async () => {
    console.log('========================================');
    console.log('🔍 CRON JOB: Checking for missing fees...');
    console.log(`⏰ Time: ${new Date().toISOString()}`);
    console.log('========================================');

    try {
        const result = await feeGeneratorService.generateFeesForAllStudents();
        console.log('✅ Missing fees check completed:', result.stats);
    } catch (error) {
        console.error('❌ Missing fees check failed:', error);
    }
});

console.log('📅 Fee cron jobs scheduled:');
console.log('   - Month-end meal adjustment: 11:59 PM (checks if last day)');
console.log('   - Next month fee generation: 12:01 AM (checks if 1st day)');
console.log('   - Current month fee (fallback): 12:05 AM (checks if 1st day)');
console.log('   - Daily missing fee check: 1:00 AM every day');