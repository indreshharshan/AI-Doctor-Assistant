"""
CLI predictor bridge: Accepts patient JSON payload via stdin or argument and outputs JSON prediction.
"""

import sys
import json
import os

current_dir = os.path.dirname(os.path.abspath(__file__))
ml_dir = current_dir
if ml_dir not in sys.path:
    sys.path.insert(0, ml_dir)

from prediction.predict_service import DiabetesPredictionService

def main():
    if len(sys.argv) > 1:
        raw_input = sys.argv[1]
    else:
        raw_input = sys.stdin.read()

    try:
        data = json.loads(raw_input)
    except Exception as e:
        print(json.dumps({"error": f"Invalid JSON input: {str(e)}"}))
        sys.exit(1)

    try:
        service = DiabetesPredictionService()
        result = service.predict_risk(data)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": f"Prediction error: {str(e)}"}))
        sys.exit(1)

if __name__ == '__main__':
    main()
