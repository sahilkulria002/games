/* Python lessons for the Coding Lab (extracted from the original game) */
window.CODE_LEVELS = {
            1: {
                title: "Level 1: Print Statements",
                correctCode: `# Print different messages to the console
print("Hello, World!")
print("Welcome to Python!")
print("This is my first program")

# You can print numbers too
print(42)
print(3.14)`,
                wordBlocks: [
                    "# Print different messages to the console",
                    "print(\"Hello, World!\")",
                    "print(\"Welcome to Python!\")",
                    "print(\"This is my first program\")",
                    "",
                    "# You can print numbers too",
                    "print(42)",
                    "print(3.14)"
                ],
                instructions: {
                    en: "The print() function is the most basic tool in Python. It displays text and values to the console (output screen). Every piece of information inside the parentheses will be displayed. You can print strings (text in quotes), numbers, and variables. Think of it like speaking to the computer - print() makes it speak back to you with whatever you give it. The # symbol creates a comment - notes that Python ignores but help humans read the code.",
                    hi: "print() function Python ka sabse basic tool hai. Yeh console (output screen) par text aur values dikhata hai. Parentheses ke andar ka sab kuch display hoga. Aap strings (quoted text), numbers, aur variables print kar sakte hain. Isliye socho: print() computer ko bolata hai 'ye bata user ko'. # symbol se comment likhte hain - ye notes hote hain jo Python ignore karta hai lekin insaan ko code samajhne mein madad karte hain."
                }
            },
            2: {
                title: "Level 2: Variables",
                correctCode: `# Variables store data
name = "Alice"
age = 25
height = 5.8

# Print the variables
print(name)
print(age)
print(height)

# You can change variables
age = 26
print(age)`,
                wordBlocks: [
                    "# Variables store data",
                    "name = \"Alice\"",
                    "age = 25",
                    "height = 5.8",
                    "",
                    "# Print the variables",
                    "print(name)",
                    "print(age)",
                    "print(height)",
                    "",
                    "# You can change variables",
                    "age = 26",
                    "print(age)"
                ],
                instructions: {
                    en: "Variables are like labeled boxes that store information. When you write 'name = \"Alice\"', you're creating a box labeled 'name' and putting the value 'Alice' in it. Later, whenever you use the word 'name', Python remembers what's inside that box. The equals sign (=) is the assignment operator - it means 'put this value into this box'. You can store text (strings), whole numbers (integers), decimal numbers (floats), and more. Variables make your code reusable and organized - instead of typing the same data everywhere, you reference it by its name.",
                    hi: "Variables labeled boxes hote hain jo information store karte hain. Jab 'name = \"Alice\"' likhte ho, to ek box banate ho jispar 'name' likha ho aur usme 'Alice' rakho. Baad mein jab 'name' use karo, Python yaad rakhta hai us box ke andar kya hai. Equals sign (=) assignment operator hai - matlab 'is box mein ye value dalo'. Aap text (strings), poore numbers (integers), decimal numbers (floats), aur kuch aur store kar sakte ho. Variables se code reusable aur organized hota hai - har jagah data type karne ki jagay bas naam use karo."
                }
            },
            3: {
                title: "Level 3: Data Types",
                correctCode: `# Different data types in Python
student_name = "Bob"          # String
student_age = 18              # Integer
student_height = 5.9          # Float (decimal)
is_active = True              # Boolean (True/False)

# Print all types
print(student_name)
print(student_age)
print(student_height)
print(is_active)

# Check types with type()
print(type(student_name))
print(type(student_age))`,
                wordBlocks: [
                    "# Different data types in Python",
                    "student_name = \"Bob\"          # String",
                    "student_age = 18              # Integer",
                    "student_height = 5.9          # Float (decimal)",
                    "is_active = True              # Boolean (True/False)",
                    "",
                    "# Print all types",
                    "print(student_name)",
                    "print(student_age)",
                    "print(student_height)",
                    "print(is_active)",
                    "",
                    "# Check types with type()",
                    "print(type(student_name))",
                    "print(type(student_age))"
                ],
                instructions: {
                    en: "Python has four main data types you'll use constantly. Strings (str) are text - always written in quotes like \"Alice\". Integers (int) are whole numbers without decimals: 5, 100, -42. Floats (float) are decimal numbers: 3.14, 9.8, 0.5. Booleans (bool) are True or False - used for yes/no decisions. Each type behaves differently. You can add numbers, but you can't add text the same way. Python has a special type() function that tells you what type a value is. Understanding data types prevents errors - trying to do math with text, for example, causes problems. Think of types as different containers: a bucket holds water, a box holds books.",
                    hi: "Python ke char main data types hote hain jo constant use hote hain. Strings (str) text hote hain - hamesha quotes mein likhe jate hain jaise \"Alice\". Integers (int) poore numbers hote hain decimal ke bina: 5, 100, -42. Floats (float) decimal numbers hote hain: 3.14, 9.8, 0.5. Booleans (bool) True ya False hote hain - haan/nahi decisions ke liye use hote hain. Har type alag tarah kaam karta hai. Aap numbers add kar sakte ho, lekin text ko same way add nahi kar sakte. type() function se pata chal sakta hai ki kaunsi type hai. Data types samajhne se errors avoid hote hain. Think like: bucket mein pani, box mein books."
                }
            },
            4: {
                title: "Level 4: Lists",
                correctCode: `# Lists store multiple items
fruits = ["apple", "banana", "cherry"]
numbers = [1, 2, 3, 4, 5]
mixed = ["Alice", 25, 5.9, True]

# Access items using index (starts at 0)
print(fruits[0])      # "apple"
print(fruits[1])      # "banana"
print(numbers[2])     # 3

# Add items to a list
fruits.append("orange")
print(fruits)

# Get list length
print(len(fruits))`,
                wordBlocks: [
                    "# Lists store multiple items",
                    "fruits = [\"apple\", \"banana\", \"cherry\"]",
                    "numbers = [1, 2, 3, 4, 5]",
                    "mixed = [\"Alice\", 25, 5.9, True]",
                    "",
                    "# Access items using index (starts at 0)",
                    "print(fruits[0])      # \"apple\"",
                    "print(fruits[1])      # \"banana\"",
                    "print(numbers[2])     # 3",
                    "",
                    "# Add items to a list",
                    "fruits.append(\"orange\")",
                    "print(fruits)",
                    "",
                    "# Get list length",
                    "print(len(fruits))"
                ],
                instructions: {
                    en: "Lists are containers that hold multiple items in a specific order. Create a list using square brackets: [\"apple\", \"banana\"]. Lists can contain strings, numbers, booleans, or even other lists - all mixed together. To access items, use an index number in square brackets like fruits[0]. IMPORTANT: Python counts starting at 0, not 1! So the first item is at index 0, second at index 1, etc. Use .append() to add items to the end. len() gives you the total number of items. Lists are 'mutable' - you can change, add, or remove items after creating them. This makes them perfect for storing collections of data that might change.",
                    hi: "Lists containers hote hain jo multiple items ko specific order mein store karte hain. List banane ke liye square brackets use karo: [\"apple\", \"banana\"]. Lists strings, numbers, booleans, ya aur bhi lists contain kar sakte hain - sab mix. Items access karne ke liye index number use karo like fruits[0]. ZAROORI: Python 0 se count karta hai, 1 se nahi! First item index 0 par, second index 1 par. .append() use karke end mein items add karo. len() total items de deta hai. Lists 'mutable' hain - banane ke baad bhi change, add, ya remove kar sakte ho. Ye data collection store karne ke liye perfect hai."
                }
            },
            5: {
                title: "Level 5: For Loops",
                correctCode: `# For loops repeat code multiple times
fruits = ["apple", "banana", "cherry", "date"]

# Loop through each item
for fruit in fruits:
    print(fruit)

# Loop with range for numbers
for i in range(5):
    print(i)

# Loop with a counter
count = 0
for number in [10, 20, 30]:
    count = count + 1
    print(count, number)`,
                wordBlocks: [
                    "# For loops repeat code multiple times",
                    "fruits = [\"apple\", \"banana\", \"cherry\", \"date\"]",
                    "",
                    "# Loop through each item",
                    "for fruit in fruits:",
                    "    print(fruit)",
                    "",
                    "# Loop with range for numbers",
                    "for i in range(5):",
                    "    print(i)",
                    "",
                    "# Loop with a counter",
                    "count = 0",
                    "for number in [10, 20, 30]:",
                    "    count = count + 1",
                    "    print(count, number)"
                ],
                instructions: {
                    en: "For loops let you repeat a block of code multiple times without writing it over and over. 'for fruit in fruits:' means 'take each fruit from the list, one by one, and do the indented code below'. Indentation (spacing) is critical in Python - the indented lines are what repeat. range(5) creates numbers 0,1,2,3,4. You can loop through lists, ranges, or strings. Each iteration, the loop variable (like 'fruit' or 'i') holds the current item. Loops save enormous amounts of code - if you need to process 1000 items, one loop does it all instead of 1000 print statements. Understanding loops is fundamental to programming.",
                    hi: "For loops code ke block ko multiple times repeat karte hain - ek ek baar likhna nahi padta. 'for fruit in fruits:' ka matlab 'har fruit ko list se, ek-ek, le aur neeche ka indented code karo'. Indentation (space) Python mein zaroori hai - indented lines hi repeat hote hain. range(5) se numbers 0,1,2,3,4 bante hain. Aap lists, ranges, ya strings se loop kar sakte ho. Har iteration mein loop variable (fruit ya i) current item hold karta hai. Loops se code ki bhut saari lines Bach jaati hain - 1000 items process karne ke liye ek loop chahiye, 1000 print nahi. Loops samajhna fundamental hai."
                }
            },
            6: {
                title: "Level 6: If/Else Conditions",
                correctCode: `# If/Else makes decisions
age = 20

if age >= 18:
    print("You are an adult")
else:
    print("You are a minor")

# Multiple conditions
score = 85

if score >= 90:
    print("Grade: A")
elif score >= 80:
    print("Grade: B")
elif score >= 70:
    print("Grade: C")
else:
    print("Grade: F")`,
                wordBlocks: [
                    "# If/Else makes decisions",
                    "age = 20",
                    "",
                    "if age >= 18:",
                    "    print(\"You are an adult\")",
                    "else:",
                    "    print(\"You are a minor\")",
                    "",
                    "# Multiple conditions",
                    "score = 85",
                    "",
                    "if score >= 90:",
                    "    print(\"Grade: A\")",
                    "elif score >= 80:",
                    "    print(\"Grade: B\")",
                    "elif score >= 70:",
                    "    print(\"Grade: C\")",
                    "else:",
                    "    print(\"Grade: F\")"
                ],
                instructions: {
                    en: "If/Else statements let your code make decisions based on conditions. 'if age >= 18:' checks if the condition is true - if yes, it runs the indented code below. 'else:' runs if the condition is false. Use comparison operators: > (greater than), < (less than), >= (greater or equal), <= (less or equal), == (equal), != (not equal). 'elif' means 'else if' - check another condition if the first was false. You can chain multiple elif statements. Python checks conditions top to bottom and stops at the first true condition - the rest are skipped. If/Else is how programs react differently to different situations, making them intelligent and responsive.",
                    hi: "If/Else statements se code decisions lete hain conditions ke basis par. 'if age >= 18:' check karta hai - agar condition true hai to indented code chalega. 'else:' chalega agar condition false hai. Comparison operators use karo: > (bada), < (chhota), >= (bada ya barabar), <= (chhota ya barabar), == (barabar), != (barabar nahi). 'elif' matlab 'else if' - ek aur condition check karo. Multiple elif chain kar sakte ho. Python top se check karta hai aur pehli true condition par rukta hai - baki skip hote hain. Isliye se code alag-alag situations mein alag response de sakta hai."
                }
            },
            7: {
                title: "Level 7: Functions",
                correctCode: `# Define a function
def greet(name):
    print("Hello, " + name)
    print("Welcome!")

# Call the function
greet("Alice")
greet("Bob")

# Function with return value
def add(a, b):
    result = a + b
    return result

sum1 = add(5, 3)
sum2 = add(10, 20)
print(sum1)
print(sum2)`,
                wordBlocks: [
                    "# Define a function",
                    "def greet(name):",
                    "    print(\"Hello, \" + name)",
                    "    print(\"Welcome!\")",
                    "",
                    "# Call the function",
                    "greet(\"Alice\")",
                    "greet(\"Bob\")",
                    "",
                    "# Function with return value",
                    "def add(a, b):",
                    "    result = a + b",
                    "    return result",
                    "",
                    "sum1 = add(5, 3)",
                    "sum2 = add(10, 20)",
                    "print(sum1)",
                    "print(sum2)"
                ],
                instructions: {
                    en: "Functions are reusable blocks of code that do a specific job. Define a function with 'def functioname(parameters):' followed by indented code. Parameters are inputs the function receives - like variables. When you call a function by name with values, it runs that code with those values. The 'return' statement sends a value back from the function. Without return, functions just execute instructions. Functions are powerful because you write code once, then use it many times with different inputs. This prevents repetition and makes code easier to maintain. As programs grow larger, functions organize code into manageable pieces.",
                    hi: "Functions reusable code blocks hote hain jo specific kaam karte hain. 'def functionname(parameters):' se function define karte ho. Parameters inputs hote hain jo function ko milte hain. Function ko call karte hue values dete ho, to ye un values ke saath code chalata hai. 'return' statement function se value wapas bhejta hai. Return ke bina function bas instructions chalata hai. Functions powerful hain kyunki ek baar code likho, phir bohot baar use karo alag-alag inputs ke saath. Ye repetition hata deta hai aur code maintain karna aasan ban jata hai. Bade programs mein functions code ko organize karte hain."
                }
            },
            8: {
                title: "Level 8: String Methods",
                correctCode: `# String methods manipulate text
message = "Hello, World!"

# Convert case
print(message.lower())
print(message.upper())

# Find and replace
print(message.replace("World", "Python"))

# Check contents
print(message.startswith("Hello"))
print(message.endswith("!"))
print("World" in message)

# Split and join
words = message.split(",")
print(words)
sentence = " ".join(["Python", "is", "fun"])
print(sentence)`,
                wordBlocks: [
                    "# String methods manipulate text",
                    "message = \"Hello, World!\"",
                    "",
                    "# Convert case",
                    "print(message.lower())",
                    "print(message.upper())",
                    "",
                    "# Find and replace",
                    "print(message.replace(\"World\", \"Python\"))",
                    "",
                    "# Check contents",
                    "print(message.startswith(\"Hello\"))",
                    "print(message.endswith(\"!\"))",
                    "print(\"World\" in message)",
                    "",
                    "# Split and join",
                    "words = message.split(\",\")",
                    "print(words)",
                    "sentence = \" \".join([\"Python\", \"is\", \"fun\"])",
                    "print(sentence)"
                ],
                instructions: {
                    en: "Strings are objects with built-in methods (functions attached to them) that manipulate text. .lower() converts to lowercase, .upper() to uppercase. .replace(old, new) finds text and swaps it. .startswith() and .endswith() check how text begins or ends - useful for validation. The 'in' keyword checks if text exists within a string. .split(separator) breaks a string into a list by a delimiter (like comma or space). .join(list) does the opposite - combines list items into one string with a separator. String methods make text processing elegant and powerful. You're not limited to the methods shown - Python has many more. Understanding that strings are objects with methods teaches an important programming concept: everything in Python is an object with capabilities.",
                    hi: "Strings objects hote hain jinak attached methods (functions) hote hain jo text manipulate karte hain. .lower() lowercase banata hai, .upper() uppercase banata hai। .replace(old, new) text find karke swap karta hai. .startswith() aur .endswith() check karte hain text kaise start ya end hota hai. 'in' keyword check karta hai text string mein hai ya nahi. .split(separator) string ko list mein todta hai delimeter se. .join(list) opposite karta hai - list items ko ek string mein combine karta hai. String methods se text processing aasan hota hai। Python ke aur bhi methods hain. Ye samajhna important hai: Python mein sab kuch object hai jo capabilities karte hain."
                }
            }
        };
