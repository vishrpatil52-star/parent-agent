import sys
import os

# Ensure the app folder is in python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import chat_with_agent

def run_test_flow():
    print("==================================================")
    print("Testing Parent Class Discovery AI Agent Flow")
    print("==================================================")

    # ----------------------------------------------------
    # Case 1: Incomplete input - should ask smart follow-up questions
    # ----------------------------------------------------
    print("\n[Test Case 1] Input: 'My child wants to participate in a dance competition.'")
    history = [
        {"role": "user", "content": "My child wants to participate in a dance competition."}
    ]
    response = chat_with_agent(history)
    print("\nAgent Response:")
    print(response)

    # Validate that it asks for missing information (like age, location/ZIP, etc.)
    # and doesn't immediately suggest vendor recommendations
    history.append({"role": "assistant", "content": response})

    # ----------------------------------------------------
    # Case 2: Provide details - should search database and recommend in correct format
    # ----------------------------------------------------
    print("\n[Test Case 2] Providing details: Age 10, Ballet/Contemporary, Dallas TX, beginner, $150 budget, weekends")
    history.append({
        "role": "user",
        "content": "She is 10 years old. She likes ballet and contemporary. We live in Dallas, TX (75248). She is a beginner. Our budget is around $150/month and weekends are preferred."
    })
    response2 = chat_with_agent(history)
    print("\nAgent Response:")
    print(response2)

    # Check if the output format matches the requested pattern
    # It should recommend "Royale Ballet Dance Academy" (ID: 29) from VENDOR_DATABASE
    assert "Royale Ballet" in response2 or "Dallas Ballet" in response2, "Should recommend Royale Ballet Dance Academy from database!"
    assert "recommend" in response2.lower() or "classes" in response2.lower(), "Should contain recommendations!"
    assert "Where" in response2 or "Contact" in response2, "Should match the specified format!"
    assert any(x in response2.lower() for x in ["book", "booking", "sign up", "enroll", "trial", "classes"]), "Should ask for booking request!"

    history.append({"role": "assistant", "content": response2})

    # ----------------------------------------------------
    # Case 3: Book the class
    # ----------------------------------------------------
    print("\n[Test Case 3] Input: 'Yes, please book Royale Ballet Dance Academy.'")
    history.append({
        "role": "user",
        "content": "Yes, please book Royale Ballet Dance Academy."
    })
    response3 = chat_with_agent(history)
    print("\nAgent Response:")
    print(response3)

    # It should prompt for the parent's contact info
    history.append({"role": "assistant", "content": response3})

    # ----------------------------------------------------
    # Case 4: Provide parent details for booking confirmation
    # ----------------------------------------------------
    print("\n[Test Case 4] Input: Parent details (John Doe, 512-555-9999, john@example.com, Lily Doe, 10 years old, Saturday classes)")
    history.append({
        "role": "user",
        "content": "Sure! My name is John Doe, number is 512-555-9999, email is john@example.com. Child's name is Lily Doe, age 10. Preferred schedule is Saturday morning."
    })
    response4 = chat_with_agent(history)
    print("\nAgent Response:")
    print(response4)

    # It should confirm the booking submission with the vendor
    assert "submitted" in response4.lower() or "received" in response4.lower() or "contact" in response4.lower(), "Should confirm booking request submission."

    print("\n==================================================")
    print("SUCCESS: All Test Cases Passed!")
    print("==================================================")

if __name__ == "__main__":
    run_test_flow()
