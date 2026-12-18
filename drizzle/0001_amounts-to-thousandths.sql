-- Amounts move from hundredths (cents) to thousandths of the currency unit so
-- three-decimal currencies such as the Bahraini dinar are stored exactly.
UPDATE `transaction` SET `amount` = `amount` * 10;
--> statement-breakpoint
UPDATE `budget` SET `amount` = `amount` * 10;
