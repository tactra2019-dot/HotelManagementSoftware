PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Settings" (
    "SettingID" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "UserID" INTEGER,
    "HotelName" TEXT NOT NULL DEFAULT 'DUA LEO LUXURY HOTEL',
    "Email" TEXT NOT NULL DEFAULT 'tactra2019@gmail.com',
    "Phone" TEXT NOT NULL DEFAULT '+84 369 972 047',
    "Address" TEXT NOT NULL DEFAULT '123 Hotel Ave, HCMC',
    "Currency" TEXT NOT NULL DEFAULT 'USD',
    "Language" TEXT NOT NULL DEFAULT 'en',
    "Theme" TEXT NOT NULL DEFAULT 'light',
    "DefaultRoomPrice" REAL NOT NULL DEFAULT 150.0,
    "Notifications" TEXT NOT NULL DEFAULT '{"bookingAlerts":true,"paymentAlerts":true,"supportAlerts":true,"housekeepingAlerts":true}',
    "UpdatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Settings_UserID_fkey" FOREIGN KEY ("UserID") REFERENCES "Users" ("UserID") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "new_Settings" (
    "SettingID",
    "UserID",
    "HotelName",
    "Email",
    "Phone",
    "Address",
    "Currency",
    "Language",
    "Theme",
    "DefaultRoomPrice",
    "Notifications",
    "UpdatedAt"
)
SELECT
    "SettingID",
    NULL,
    "HotelName",
    "Email",
    "Phone",
    "Address",
    "Currency",
    "Language",
    'light',
    "DefaultRoomPrice",
    "Notifications",
    "UpdatedAt"
FROM "Settings";

DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";

CREATE UNIQUE INDEX "Settings_UserID_key" ON "Settings"("UserID");

PRAGMA foreign_keys=ON;
