CREATE TABLE `app_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`appRole` enum('manager','assistant','barber') NOT NULL,
	`pin` varchar(10) NOT NULL,
	`barberId` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `app_users_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `appointments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`barberId` int NOT NULL,
	`serviceIds` json NOT NULL,
	`date` varchar(10) NOT NULL,
	`time` varchar(5) NOT NULL,
	`status` enum('scheduled','confirmed','completed','cancelled') NOT NULL DEFAULT 'scheduled',
	`totalPrice` decimal(10,2) NOT NULL,
	`notes` text,
	`recurringId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `appointments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `barbers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`phone` varchar(30) NOT NULL,
	`email` varchar(320),
	`photoUrl` text,
	`bio` text,
	`specialties` json,
	`yearsExperience` int,
	`instagram` varchar(100),
	`commissionRate` decimal(5,2) NOT NULL DEFAULT '0',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `barbers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`phone` varchar(30) NOT NULL,
	`email` varchar(320),
	`birthDate` varchar(10),
	`photoUrl` text,
	`instagramHandle` varchar(100),
	`instagramPhotoUrl` text,
	`instagramAnalysis` json,
	`otherSocialMedia` json,
	`notes` text,
	`loyaltyPoints` int DEFAULT 0,
	`referralCode` varchar(20),
	`referredBy` int,
	`birthdayBonusYear` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `clients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `commissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`barberId` int NOT NULL,
	`period` varchar(7) NOT NULL,
	`totalSales` decimal(10,2) NOT NULL,
	`commissionRate` decimal(5,2) NOT NULL,
	`commissionAmount` decimal(10,2) NOT NULL,
	`commissionStatus` enum('pending','paid') NOT NULL DEFAULT 'pending',
	`paidAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `commissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `financial_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('income','expense') NOT NULL,
	`category` varchar(100) NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`description` text,
	`appointmentId` int,
	`barberId` int,
	`paymentMethod` enum('cash','card','pix','stripe','other'),
	`paymentLinkId` varchar(255),
	`date` varchar(10) NOT NULL,
	`isRecurring` boolean DEFAULT false,
	`recurrenceType` enum('none','weekly','monthly','yearly'),
	`recurrenceEndDate` varchar(10),
	`parentRecordId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `financial_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `haircut_photos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`photoUrl` text NOT NULL,
	`clientId` int,
	`barberId` int NOT NULL,
	`appointmentId` int,
	`category` varchar(50) NOT NULL,
	`tags` json,
	`description` text,
	`isFeatured` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `haircut_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `loyalty_rewards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`pointsCost` int NOT NULL,
	`rewardType` enum('discount','free_service','gift') NOT NULL,
	`discountValue` decimal(10,2),
	`discountType` enum('fixed','percentage'),
	`serviceId` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `loyalty_rewards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `partners` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`sharePercentage` decimal(5,2) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `partners_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `points_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`transactionType` enum('earned','redeemed','expired','bonus','adjusted','referral','birthday') NOT NULL,
	`points` int NOT NULL,
	`description` text,
	`appointmentId` int,
	`rewardId` int,
	`referralId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `points_transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`category` varchar(50) NOT NULL,
	`brand` varchar(100),
	`sku` varchar(50),
	`costPrice` decimal(10,2) NOT NULL,
	`salePrice` decimal(10,2) NOT NULL,
	`currentStock` int NOT NULL DEFAULT 0,
	`minStock` int NOT NULL DEFAULT 5,
	`maxStock` int,
	`productStatus` enum('active','inactive','discontinued') NOT NULL DEFAULT 'active',
	`imageUrl` text,
	`supplier` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `profit_distributions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`period` varchar(7) NOT NULL,
	`totalRevenue` decimal(10,2) NOT NULL,
	`totalExpenses` decimal(10,2) NOT NULL,
	`totalCommissions` decimal(10,2) NOT NULL,
	`netProfit` decimal(10,2) NOT NULL,
	`distributions` json NOT NULL,
	`distributionStatus` enum('calculated','distributed') NOT NULL DEFAULT 'calculated',
	`distributedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `profit_distributions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recurring_appointments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`barberId` int NOT NULL,
	`serviceIds` json NOT NULL,
	`time` varchar(5) NOT NULL,
	`dayOfWeek` int NOT NULL,
	`interval_type` enum('weekly','biweekly','triweekly','monthly') NOT NULL,
	`totalPrice` decimal(10,2) NOT NULL,
	`notes` text,
	`startDate` varchar(10) NOT NULL,
	`endDate` varchar(10),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `recurring_appointments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `referrals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referrerId` int NOT NULL,
	`referredId` int NOT NULL,
	`referralStatus` enum('pending','completed','expired') NOT NULL DEFAULT 'pending',
	`referrerBonusAwarded` boolean NOT NULL DEFAULT false,
	`referredBonusAwarded` boolean NOT NULL DEFAULT false,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referrals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reward_redemptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`rewardId` int NOT NULL,
	`pointsUsed` int NOT NULL,
	`redemptionStatus` enum('pending','used','expired') NOT NULL DEFAULT 'pending',
	`usedAt` timestamp,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reward_redemptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `service_reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`appointmentId` int NOT NULL,
	`clientId` int NOT NULL,
	`barberId` int NOT NULL,
	`rating` int NOT NULL,
	`comment` text,
	`serviceQuality` int NOT NULL,
	`punctuality` int NOT NULL,
	`cleanliness` int NOT NULL,
	`wouldRecommend` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `service_reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `services` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`price` decimal(10,2) NOT NULL,
	`duration` int NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `services_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`barbershopName` varchar(255) NOT NULL DEFAULT 'Minha Barbearia',
	`logoUrl` text,
	`phone` varchar(30),
	`address` text,
	`openTime` varchar(5) NOT NULL DEFAULT '09:00',
	`closeTime` varchar(5) NOT NULL DEFAULT '19:00',
	`workDays` json NOT NULL,
	`weekSchedule` json,
	`slotDuration` int NOT NULL DEFAULT 30,
	`currency` varchar(5) NOT NULL DEFAULT 'BRL',
	`loyaltyEnabled` boolean DEFAULT true,
	`pointsPerReal` int DEFAULT 1,
	`referralEnabled` boolean DEFAULT true,
	`referralBonusPoints` int DEFAULT 100,
	`referredBonusPoints` int DEFAULT 50,
	`birthdayBonusEnabled` boolean DEFAULT true,
	`birthdayBonusPoints` int DEFAULT 200,
	`customColors` json,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shop_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stock_movements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`movementType` enum('purchase','sale','adjustment','transfer_in','transfer_out','loss','return') NOT NULL,
	`quantity` int NOT NULL,
	`previousStock` int NOT NULL,
	`newStock` int NOT NULL,
	`unitCost` decimal(10,2),
	`totalCost` decimal(10,2),
	`reason` text,
	`referenceId` int,
	`referenceType` varchar(50),
	`createdBy` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stock_movements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE TABLE `waitlist` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`barberId` int,
	`serviceIds` json NOT NULL,
	`preferredDate` varchar(10) NOT NULL,
	`preferredTimeStart` varchar(5),
	`preferredTimeEnd` varchar(5),
	`flexibleDate` boolean DEFAULT false,
	`flexibleBarber` boolean DEFAULT false,
	`waitlistStatus` enum('waiting','notified','converted','expired','cancelled') NOT NULL DEFAULT 'waiting',
	`waitlistPriority` enum('normal','high','vip') NOT NULL DEFAULT 'normal',
	`notes` text,
	`notifiedAt` timestamp,
	`convertedAppointmentId` int,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `waitlist_id` PRIMARY KEY(`id`)
);
