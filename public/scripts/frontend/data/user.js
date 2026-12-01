export default class User {
    constructor(firstName, lastName, email, address, creditCard = null, storage = window.localStorage) {
    this.firstName = firstName;
    this.lastName = lastName;
    this.email = email;
    this.address = address;
    this.creditCard = creditCard;
    this.storage = storage;
    }

    changeEmail(newEmail) {
        if (typeof newEmail !== "string" || !newEmail.includes("@")) {
            throw new Error("Invalid email address.");
        }
        this.email = newEmail;
        this.save();
    }

    changeAddress(newAddress) {
        if (typeof newAddress !== "string" || newAddress.trim() === "") {
            throw new Error("Invalid address.");
        }
        this.address = newAddress;
        this.save();
    }

    changeCreditCard(newCreditCard) {
        if (newCreditCard !== null && (typeof newCreditCard !== "string" || !/^\d{16}$/.test(newCreditCard))) {
            throw new Error("Invalid credit card number.");
        }
        this.creditCard = newCreditCard;
        this.save();
    }

    save() {
        try {
            const userData = {
                firstName: this.firstName,
                lastName: this.lastName,
                email: this.email,
                address: this.address,
                creditCard: this.creditCard
            };
            this.storage.setItem("kjs-shop-user", JSON.stringify(userData));
        } catch (error) {
            console.warn("Unable to save user data:", error);
        }
    }

    static load(storage = window.localStorage) {
        try {
            const saved = JSON.parse(storage.getItem("kjs-shop-user"));
            if (saved && typeof saved === "object") {
                return new User(
                    saved.firstName || "",
                    saved.lastName || "",
                    saved.email || "",
                    saved.address || "",
                    saved.creditCard || null,
                    storage
                );
            }
        } catch (error) {
            console.warn("Unable to load user data:", error);
        }
        return new User("", "", "", "", null, storage);
    }  
    
  
}
