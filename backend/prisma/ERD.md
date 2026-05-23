```mermaid
erDiagram

  "Users" {
    Int UserID "🗝️"
    String Username 
    String PasswordHash 
    String FullName "❓"
    String Role 
    String Avatar "❓"
    DateTime UpdatedAt 
    }
  

  "SupportTickets" {
    Int SupportID "🗝️"
    String Subject 
    String Message 
    String IssueType 
    String Status 
    String AdminReply "❓"
    DateTime ResolvedAt "❓"
    DateTime CreatedAt 
    DateTime UpdatedAt 
    }
  

  "Settings" {
    Int SettingID "🗝️"
    String HotelName 
    String Email 
    String Phone 
    String Address 
    String Currency 
    String Language 
    String Theme 
    Float DefaultRoomPrice 
    String Notifications 
    DateTime UpdatedAt 
    }
  

  "Notifications" {
    Int NotificationID "🗝️"
    String Title 
    String Message 
    String Type 
    Boolean IsRead 
    DateTime CreatedAt 
    }
  

  "RoomTypes" {
    Int RoomTypeID "🗝️"
    String TypeName 
    Float Price 
    Int MaxPersons 
    String ImageURL "❓"
    }
  

  "Rooms" {
    Int RoomID "🗝️"
    String RoomNumber 
    Int Floor 
    String Status 
    Float Price "❓"
    String ImageURL "❓"
    DateTime CreatedAt 
    }
  

  "Guests" {
    Int GuestID "🗝️"
    String FullName 
    String Email "❓"
    String PhoneNumber 
    String IdentityNumber "❓"
    String Nationality "❓"
    String Address "❓"
    DateTime DateOfBirth "❓"
    Int TotalVisits 
    Int LoyaltyPoints 
    }
  

  "Bookings" {
    Int BookingID "🗝️"
    DateTime CheckInDate 
    DateTime CheckOutDate 
    Float TotalAmount 
    String Status 
    DateTime CreatedAt 
    }
  

  "ServiceRequests" {
    Int RequestID "🗝️"
    String Type 
    String Message "❓"
    String Status 
    String AssignedTo "❓"
    Float Amount 
    DateTime CreatedAt 
    DateTime UpdatedAt 
    }
  

  "FinancialLogs" {
    Int LogID "🗝️"
    Float Amount 
    DateTime Date 
    String Status 
    String PaymentMethod "❓"
    String Description "❓"
    DateTime PaidAt "❓"
    }
  
    "SupportTickets" }o--|| "Users" : "User"
    "Settings" |o--|o "Users" : "User"
    "Rooms" }o--|| "RoomTypes" : "RoomType"
    "Guests" |o--|o "Users" : "User"
    "Bookings" }o--|| "Guests" : "Guest"
    "Bookings" }o--|| "Rooms" : "Room"
    "ServiceRequests" }o--|| "Rooms" : "Room"
    "ServiceRequests" }o--|o "Guests" : "Guest"
    "FinancialLogs" }o--|| "Bookings" : "Booking"
```
