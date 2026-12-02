"""Smart Waste Management System
A beginner-friendly command-line academic project using Python file handling.
"""

DATA_FILE = "waste_data.txt"

CATEGORIES = {
    "1": ("Biodegradable", "Compost it or send it to an organic-waste facility."),
    "2": ("Recyclable", "Clean and separate it for an authorized recycling center."),
    "3": ("Non-recyclable", "Use the local municipal disposal process."),
    "4": ("Hazardous", "Keep it safely packaged and use a specialist household hazardous-waste collection.")
}


def load_records():
    """Load saved waste records from the text file."""
    records = []
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            for line in file:
                parts = line.rstrip("\n").split("|")
                if len(parts) == 3:
                    name, category, quantity_text = parts
                    try:
                        records.append({
                            "name": name,
                            "category": category,
                            "quantity": float(quantity_text)
                        })
                    except ValueError:
                        continue
    except FileNotFoundError:
        pass
    return records


def save_record(record):
    """Append one waste record to the data file."""
    safe_name = record["name"].replace("|", "/").replace("\n", " ")
    with open(DATA_FILE, "a", encoding="utf-8") as file:
        file.write(
            f'{safe_name}|{record["category"]}|{record["quantity"]:.2f}\n'
        )


def add_waste(records):
    print("\n--- Add Waste Record ---")
    name = input("Enter waste item (e.g., vegetable peels, paper): ").strip()
    if not name:
        print("Waste item name cannot be empty.")
        return

    print("Choose waste category:")
    for key, (category, _) in CATEGORIES.items():
        print(f"{key}. {category}")

    choice = input("Enter category number: ").strip()
    if choice not in CATEGORIES:
        print("Invalid category.")
        return

    try:
        quantity = float(input("Enter quantity in kg: "))
        if quantity <= 0:
            print("Quantity must be greater than zero.")
            return
    except ValueError:
        print("Please enter a valid numeric quantity.")
        return

    category = CATEGORIES[choice][0]
    record = {"name": name, "category": category, "quantity": quantity}
    records.append(record)
    save_record(record)

    print(f"\nRecord added successfully.")
    print(f"Suggested action: {CATEGORIES[choice][1]}")


def view_records(records):
    print("\n--- Waste Collection Records ---")
    if not records:
        print("No records found. Add a waste record first.")
        return

    print(f'{"No.":<5} {"Waste Item":<25} {"Category":<20} {"Quantity (kg)":>14}')
    print("-" * 68)
    for index, record in enumerate(records, start=1):
        print(
            f'{index:<5} {record["name"][:24]:<25} '
            f'{record["category"]:<20} {record["quantity"]:>14.2f}'
        )


def show_summary(records):
    print("\n--- Waste Summary ---")
    if not records:
        print("No waste data available yet.")
        return

    totals = {category: 0.0 for category, _ in CATEGORIES.values()}
    for record in records:
        totals[record["category"]] += record["quantity"]

    grand_total = sum(totals.values())
    for category, amount in totals.items():
        print(f"{category}: {amount:.2f} kg")
    print("-" * 32)
    print(f"Total waste recorded: {grand_total:.2f} kg")

    if grand_total:
        recyclable_share = totals["Recyclable"] / grand_total * 100
        print(f"Recyclable share: {recyclable_share:.1f}%")


def show_disposal_guide():
    print("\n--- Waste Disposal Guide ---")
    examples = {
        "Biodegradable": "Fruit and vegetable peels, food scraps, dry leaves.",
        "Recyclable": "Clean paper, cardboard, glass bottles, metal cans.",
        "Non-recyclable": "Mixed or contaminated waste that cannot be recycled locally.",
        "Hazardous": "Household batteries, paint, cleaning chemicals, fluorescent bulbs."
    }
    for category, guidance in examples.items():
        print(f"\n{category}")
        print(f"Examples: {guidance}")
        for _, (name, advice) in CATEGORIES.items():
            if name == category:
                print(f"Suggested action: {advice}")


def main():
    records = load_records()
    while True:
        print("\n====================================")
        print("      SMART WASTE MANAGEMENT")
        print("====================================")
        print("1. Add waste record")
        print("2. View all records")
        print("3. View waste summary")
        print("4. Waste disposal guide")
        print("5. Exit")

        choice = input("Enter your choice: ").strip()
        if choice == "1":
            add_waste(records)
        elif choice == "2":
            view_records(records)
        elif choice == "3":
            show_summary(records)
        elif choice == "4":
            show_disposal_guide()
        elif choice == "5":
            print("Thank you for using Smart Waste Management!")
            break
        else:
            print("Invalid choice. Please select 1 to 5.")


if __name__ == "__main__":
    main()
